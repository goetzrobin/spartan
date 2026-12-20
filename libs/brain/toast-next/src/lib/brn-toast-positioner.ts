import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	NgZone,
	numberAttribute,
	type OnChanges,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { brnProgram, brnPx } from '@spartan-ng/brain/core';
import {
	type BrnAlign,
	type BrnAlignCollision,
	type BrnAnchor,
	type BrnFallbackAxisSide,
	type BrnFloatTarget,
	brnFollowFloat,
	type BrnOffset,
	type BrnPlacement,
	type BrnSideCollision,
	type BrnSideSetting,
} from '@spartan-ng/brain/popover-next';
import { EMPTY, Observable, Subject } from 'rxjs';
import { filter, mergeMap, takeUntil } from 'rxjs/operators';
import { injectBrnToastProvider } from './brn-toast-provider';
import {
	BRN_TOAST_NO_POSITIONER_PROPS,
	brnToastAnchoring,
	brnToastFloatSettings,
	type BrnToastPositionerProps,
} from './model/brn-toast-anchoring';
import { brnToastPlacementOf, brnToastStackIndex } from './model/brn-toast-derived';
import type { BrnToastEntry } from './model/brn-toast-model';
import {
	brnInitialToastPositioner,
	type BrnToastFollow,
	brnToastPositionerAlign,
	type BrnToastPositionerCommand,
	type BrnToastPositionerEvent,
	brnToastPositionerSide,
	type BrnToastPositionerState,
	brnToastPositionerUpdate,
} from './model/brn-toast-positioner';

interface BrnToastPlaced {
	readonly token: number;
	readonly placement: BrnPlacement;
}

function optionalPx(value: unknown): number | undefined {
	return value === undefined || value === null ? undefined : numberAttribute(value);
}

function optionalBoolean(value: unknown): boolean | undefined {
	return value === undefined || value === null ? undefined : booleanAttribute(value);
}

@Directive({
	selector: '[brnToastPositioner],brn-toast-positioner',
	exportAs: 'brnToastPositioner',
	host: {
		role: 'presentation',
		'[attr.data-side]': 'resolvedSide()',
		'[attr.data-align]': 'resolvedAlign()',
		'[style.--toast-index]': '_index()',
		'[style.transition]': '_entry().phase === "starting" ? "none" : null',
	},
})
export class BrnToastPositioner<Data = unknown> implements OnChanges {
	private readonly _provider = injectBrnToastProvider<Data>('BrnToastPositioner');
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _zone = inject(NgZone);
	private readonly _commands = new Subject<BrnToastPositionerCommand<BrnAnchor, HTMLElement>>();

	public readonly toast = input.required<BrnToastEntry<Data>>();
	public readonly anchor = input<BrnAnchor | null | undefined>(undefined);
	public readonly side = input<BrnSideSetting | undefined>(undefined);
	public readonly align = input<BrnAlign | undefined>(undefined);
	public readonly sideOffset = input<BrnOffset | undefined>(undefined);
	public readonly alignOffset = input<BrnOffset | undefined>(undefined);
	public readonly collisionPadding = input<number | undefined, unknown>(undefined, { transform: optionalPx });
	public readonly arrowPadding = input<number | undefined, unknown>(undefined, { transform: optionalPx });
	public readonly sideCollision = input<BrnSideCollision | undefined>(undefined);
	public readonly alignCollision = input<BrnAlignCollision | undefined>(undefined);
	public readonly fallbackAxisSide = input<BrnFallbackAxisSide | undefined>(undefined);
	public readonly disableAnchorTracking = input<boolean | undefined, unknown>(undefined, {
		transform: optionalBoolean,
	});

	private readonly _program = brnProgram<
		BrnToastPositionerState<BrnAnchor, HTMLElement>,
		BrnToastPositionerEvent<BrnAnchor, HTMLElement>,
		BrnToastPositionerCommand<BrnAnchor, HTMLElement>,
		null
	>({
		initial: brnInitialToastPositioner(brnToastFloatSettings(BRN_TOAST_NO_POSITIONER_PROPS, null)),
		update: (state, event) => ({ ...brnToastPositionerUpdate(state, event), result: null }),
		run: (command) => {
			this._commands.next(command);
		},
	});

	protected readonly _entry = computed(
		() => this._provider.toasts().find((entry) => entry.id === this.toast().id) ?? this.toast(),
	);
	protected readonly _index = computed(() =>
		brnToastStackIndex(this._entry(), brnToastPlacementOf(this._provider.placements(), this._entry().id)),
	);
	public readonly resolvedSide = computed(() => brnToastPositionerSide(this._program.state()));
	public readonly resolvedAlign = computed(() => brnToastPositionerAlign(this._program.state()));

	constructor() {
		this._commands
			.pipe(
				mergeMap((command) => this._placements(command)),
				takeUntilDestroyed(),
			)
			.subscribe(({ token, placement }) => {
				this._program.send({ type: 'placed', token, placement });
			});
		afterNextRender(() => {
			this._program.send({ type: 'rendered' });
		});
		inject(DestroyRef).onDestroy(() => {
			this._program.send({ type: 'destroyed' });
		});
	}

	ngOnChanges(): void {
		const own = this._ownProps();
		const carried = this.toast().content.positionerProps;
		this._program.send({
			type: 'props-changed',
			anchoring: brnToastAnchoring(own, carried),
			settings: brnToastFloatSettings(own, carried),
		});
	}

	public arrowAttached(arrow: HTMLElement): void {
		this._program.send({ type: 'arrow-attached', arrow });
	}

	public arrowDetached(arrow: HTMLElement): void {
		this._program.send({ type: 'arrow-detached', arrow });
	}

	private _ownProps(): BrnToastPositionerProps {
		const anchor = this.anchor();
		const collisionPadding = this.collisionPadding();
		const arrowPadding = this.arrowPadding();
		return {
			anchor: anchor === undefined ? { kind: 'unset' } : { kind: 'set', anchor },
			side: this.side() ?? null,
			align: this.align() ?? null,
			sideOffset: this.sideOffset() ?? null,
			alignOffset: this.alignOffset() ?? null,
			collisionPadding: collisionPadding === undefined ? null : brnPx(collisionPadding),
			arrowPadding: arrowPadding === undefined ? null : brnPx(arrowPadding),
			sideCollision: this.sideCollision() ?? null,
			alignCollision: this.alignCollision() ?? null,
			fallbackAxisSide: this.fallbackAxisSide() ?? null,
			disableAnchorTracking: this.disableAnchorTracking() ?? null,
		};
	}

	private _placements(command: BrnToastPositionerCommand<BrnAnchor, HTMLElement>): Observable<BrnToastPlaced> {
		switch (command.type) {
			case 'start-follow': {
				const token = command.token;
				const stopped = this._commands.pipe(filter((next) => next.type === 'stop-follow' && next.token === token));
				return this._follow(token, command.follow).pipe(takeUntil(stopped));
			}
			case 'stop-follow': {
				return EMPTY;
			}
		}
	}

	private _follow(
		token: number,
		{ anchoring, arrow }: BrnToastFollow<BrnAnchor, HTMLElement>,
	): Observable<BrnToastPlaced> {
		const target: BrnFloatTarget = {
			anchor: anchoring.anchor,
			positioner: this._element,
			popup: null,
			arrow,
			method: 'transform',
			rootBoundary: 'viewport',
			settings: anchoring.settings,
			reference: null,
		};
		const tracking = anchoring.tracking;
		const follows = { ancestorScroll: tracking, elementResize: tracking, layoutShift: tracking, animationFrame: false };
		return new Observable<BrnToastPlaced>((subscriber) =>
			this._zone.runOutsideAngular(() =>
				brnFollowFloat(target, follows, (placement) => {
					this._zone.run(() => {
						subscriber.next({ token, placement });
					});
				}),
			),
		);
	}
}
