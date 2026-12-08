import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	ElementRef,
	Injector,
	NgZone,
	type OnInit,
	afterNextRender,
	computed,
	inject,
	input,
	signal,
	viewChild,
} from '@angular/core';
import { brnPx } from '@spartan-ng/brain/core';
import { brnAfterAnimations, brnAfterFrame } from './brn-popover-animations';
import { brnPopoverFamilyMessage, injectBrnPopoverParent } from './brn-popover-parent';
import type { BrnPopoverOwnerChange, BrnPopoverViewportRef } from './brn-popover-registry';
import { brnPopoverInstant } from './model/brn-popover-derived';
import type { BrnTriggerId } from './model/brn-popover-model';
import {
	type BrnPopoverViewportCaptured,
	type BrnPopoverViewportCommand,
	type BrnPopoverViewportEvent,
	type BrnPopoverViewportPoint,
	brnPopoverViewportShowing,
	initialBrnPopoverViewportState,
	nextBrnPopoverViewportState,
} from './model/brn-popover-viewport';
import {
	brnPopoverViewportContentKey,
	brnPopoverViewportMorphPhase,
	brnPopoverViewportPrevious,
	brnPopoverViewportTransitioning,
} from './model/brn-popover-viewport-derived';

export type BrnPopoverViewportNodes = readonly Node[];

function centerOf(element: HTMLElement | null): BrnPopoverViewportPoint | null {
	if (element === null) return null;
	const rect = element.getBoundingClientRect();
	return { x: brnPx(rect.left + rect.width / 2), y: brnPx(rect.top + rect.height / 2) };
}

@Directive({ selector: '[brnPopoverViewportSnapshot]' })
export class BrnPopoverViewportSnapshot implements OnInit {
	public readonly snapshot = input.required<BrnPopoverViewportNodes>({ alias: 'brnPopoverViewportSnapshot' });
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	ngOnInit(): void {
		this._element.replaceChildren(...this.snapshot());
	}
}

@Directive({ selector: '[brnPopoverViewportCurrent]' })
export class BrnPopoverViewportCurrent {
	constructor() {
		inject(BrnPopoverViewport).currentMounted();
	}
}

const TEMPLATE = `
	@for (previous of _previous(); track previous.morph) {
		<div
			data-previous
			inert
			[brnPopoverViewportSnapshot]="previous.snapshot"
			[style.position]="'absolute'"
			[style.--popup-width.px]="previous.width"
			[style.--popup-height.px]="previous.height"
			[attr.data-ending-style]="_phase() === 'ending' ? '' : null"
			#previous
		></div>
	}
	@for (current of _currents(); track current.key) {
		<div brnPopoverViewportCurrent data-current [attr.data-starting-style]="_phase() === 'starting' ? '' : null" #current>
			<ng-content />
		</div>
	}
`;

const HOST = {
	'[style.display]': '"block"',
	'[style.position]': '"relative"',
	'[attr.data-transitioning]': '_transitioning() ? "" : null',
	'[attr.data-activation-direction]': '_state().direction',
	'[attr.data-instant]': '_instant()',
} as const;

@Component({
	selector: '[brnPopoverViewport],brn-popover-viewport,[brnHoverCardViewport],brn-hover-card-viewport',
	exportAs: 'brnPopoverViewport',
	imports: [BrnPopoverViewportSnapshot, BrnPopoverViewportCurrent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: HOST,
	template: TEMPLATE,
})
export class BrnPopoverViewport implements BrnPopoverViewportRef {
	private readonly _popover = injectBrnPopoverParent('brnPopoverViewport');
	private readonly _injector = inject(Injector);
	private readonly _zone = inject(NgZone);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _current = viewChild<ElementRef<HTMLElement>>('current');
	private readonly _previousElement = viewChild<ElementRef<HTMLElement>>('previous');
	protected readonly _state = signal(initialBrnPopoverViewportState<BrnPopoverViewportNodes>());

	protected readonly _transitioning = computed(() => brnPopoverViewportTransitioning(this._state()));
	protected readonly _phase = computed(() => brnPopoverViewportMorphPhase(this._state()));
	protected readonly _previous = computed(() => brnPopoverViewportPrevious(this._state()));
	protected readonly _currents = computed(() => [
		{ key: brnPopoverViewportContentKey(this._state(), this._popover.owner().payload()) },
	]);
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state()));

	constructor() {
		if (this._popover.parts.content() === null) {
			throw new Error(
				brnPopoverFamilyMessage(
					'BrnPopover: brnPopoverViewport must be placed inside an element with brnPopoverContent.',
				),
			);
		}
		this._destroyRef.onDestroy(this._popover.parts.registerViewport(this));
	}

	public ownerChanged(change: BrnPopoverOwnerChange): void {
		if (change.to !== null) {
			this._dispatch(this._shown(change.to));
		} else if (this._popover.isOpen()) {
			this._dispatch({ type: 'owner-gone' });
		} else {
			this._dispatch({ type: 'popup-closed' });
		}
	}

	public currentMounted(): void {
		this._dispatch({ type: 'current-mounted' });
	}

	private _shown(trigger: BrnTriggerId): BrnPopoverViewportEvent<BrnPopoverViewportNodes> {
		const owner = this._popover.owner();
		const from = brnPopoverViewportShowing(this._state());
		return {
			type: 'trigger-shown',
			trigger,
			payload: owner.payload(),
			previousPayload: from === null ? null : (owner.triggers().get(from)?.payload() ?? null),
			captured: this._capture(from, trigger),
		};
	}

	private _capture(from: BrnTriggerId | null, to: BrnTriggerId): BrnPopoverViewportCaptured<BrnPopoverViewportNodes> {
		const current = this._current()?.nativeElement ?? null;
		const popup = this._popover.parts.content();
		if (from === null || from === to || current === null || popup === null) return { kind: 'none' };
		return {
			kind: 'taken',
			snapshot: Array.from(current.childNodes, (node) => node.cloneNode(true)),
			width: brnPx(popup.offsetWidth),
			height: brnPx(popup.offsetHeight),
			from: centerOf(this._popover.parts.triggerElement(from)),
			to: centerOf(this._popover.parts.triggerElement(to)),
		};
	}

	private _dispatch(event: BrnPopoverViewportEvent<BrnPopoverViewportNodes>): void {
		const step = nextBrnPopoverViewportState(this._state(), event);
		this._state.set(step.state);
		for (const command of step.commands) this._run(command);
	}

	private _run(command: BrnPopoverViewportCommand): void {
		switch (command.type) {
			case 'await-frame': {
				this._afterRender(() => {
					brnAfterFrame(this._destroyRef, this._zone, () => {
						this._dispatch({ type: 'frame-painted', morph: command.morph });
					});
				});
				return;
			}
			case 'await-animations': {
				this._afterRender(() => {
					brnAfterAnimations(this._element('current'), this._zone, () => {
						brnAfterAnimations(this._element('previous'), this._zone, () => {
							this._dispatch({ type: 'animations-finished', morph: command.morph });
						});
					});
				});
				return;
			}
		}
	}

	private _element(part: 'current' | 'previous'): () => HTMLElement | null {
		return () => (part === 'current' ? this._current() : this._previousElement())?.nativeElement ?? null;
	}

	private _afterRender(write: () => void): void {
		afterNextRender({ write }, { injector: this._injector });
	}
}
