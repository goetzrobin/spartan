import { NgTemplateOutlet } from '@angular/common';
import {
	type AfterContentInit,
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	type DoCheck,
	ElementRef,
	Injector,
	NgZone,
	type OnChanges,
	TemplateRef,
	ViewContainerRef,
	afterNextRender,
	computed,
	contentChild,
	inject,
	input,
	signal,
	viewChild,
} from '@angular/core';
import { brnPx } from '@spartan-ng/brain/core';
import { BRN_POPOVER_INSTANT_RULE, brnPopoverFamilyMessage, injectBrnPopoverParent } from './brn-popover-parent';
import type { BrnPopoverViewportRef } from './brn-popover-registry';
import { BrnTimeExecutor } from './brn-popover-time-executor';
import { brnPopoverInstantFor } from './model/brn-popover-derived';
import type { BrnPopoverOwnerChange, BrnTriggerId } from './model/brn-popover-model';
import {
	type BrnPopoverViewportCaptured,
	type BrnPopoverViewportCommand,
	type BrnPopoverViewportContext,
	type BrnPopoverViewportEvent,
	type BrnPopoverViewportPoint,
	type BrnPopoverViewportPoints,
	initialBrnPopoverViewportState,
} from './model/brn-popover-viewport';
import {
	brnPopoverViewportContentKey,
	brnPopoverViewportDirection,
	brnPopoverViewportMorphPhase,
	brnPopoverViewportPrevious,
	brnPopoverViewportTransitioning,
} from './model/brn-popover-viewport-derived';
import { brnPopoverViewportShowing, nextBrnPopoverViewportState } from './model/brn-popover-viewport-steps';

export type BrnPopoverViewportNodes = readonly Node[];

const BRN_VIEWPORT_ACTIVATION_TOLERANCE = brnPx(5);
const VIEWPORT_CONTEXT: BrnPopoverViewportContext = { activationTolerance: BRN_VIEWPORT_ACTIVATION_TOLERANCE };

function centerOf(element: HTMLElement): BrnPopoverViewportPoint {
	const rect = element.getBoundingClientRect();
	return { x: brnPx(rect.left + rect.width / 2), y: brnPx(rect.top + rect.height / 2) };
}

function pointsBetween(from: HTMLElement | null, to: HTMLElement | null): BrnPopoverViewportPoints {
	if (from === null || to === null) return { kind: 'unmeasured' };
	return { kind: 'measured', from: centerOf(from), to: centerOf(to) };
}

function withoutIds(node: Node): Node {
	const copy = node.cloneNode(true);
	if (copy instanceof Element) {
		copy.removeAttribute('id');
		for (const element of Array.from(copy.querySelectorAll('[id]'))) element.removeAttribute('id');
	}
	return copy;
}

@Directive({ selector: '[brnPopoverViewportContent]' })
export class BrnPopoverViewportContent {
	public readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Directive({ selector: '[brnPopoverViewportSnapshot]' })
export class BrnPopoverViewportSnapshot implements OnChanges {
	public readonly snapshot = input.required<BrnPopoverViewportNodes>({ alias: 'brnPopoverViewportSnapshot' });
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	ngOnChanges(): void {
		this._element.replaceChildren(...this.snapshot());
	}
}

@Component({
	selector: 'brn-popover-viewport-frames',
	imports: [NgTemplateOutlet, BrnPopoverViewportSnapshot],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[style.display]': '"contents"' },
	template: `
		@if (viewport().previous(); as previous) {
			<div
				data-previous
				inert
				[brnPopoverViewportSnapshot]="previous.snapshot"
				[style.position]="'absolute'"
				[style.--popup-width.px]="previous.width"
				[style.--popup-height.px]="previous.height"
				[attr.data-ending-style]="viewport().phase() === 'ending' ? '' : null"
			></div>
		}
		@for (current of viewport().currents(); track current.key) {
			<div data-current [attr.data-starting-style]="viewport().phase() === 'starting' ? '' : null" #current>
				<ng-container [ngTemplateOutlet]="viewport().template()" />
			</div>
		}
	`,
})
export class BrnPopoverViewportFrames {
	public readonly viewport = input.required<BrnPopoverViewport>();
	public readonly current = viewChild<ElementRef<HTMLElement>>('current');
}

@Directive({
	selector: '[brnPopoverViewport]',
	exportAs: 'brnPopoverViewport',
	host: {
		'[style.display]': '"block"',
		'[style.position]': '"relative"',
		'[attr.data-transitioning]': 'transitioning() ? "" : null',
		'[attr.data-activation-direction]': '_direction()',
		'[attr.data-instant]': '_instant()',
	},
})
export class BrnPopoverViewport implements BrnPopoverViewportRef, AfterContentInit, DoCheck {
	private readonly _popover = injectBrnPopoverParent('brnPopoverViewport');
	private readonly _rule = inject(BRN_POPOVER_INSTANT_RULE);
	private readonly _injector = inject(Injector);
	private readonly _zone = inject(NgZone);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _content = contentChild(BrnPopoverViewportContent);
	private readonly _untemplated = brnPopoverFamilyMessage(
		'BrnPopover: brnPopoverViewport needs its content in an <ng-template brnPopoverViewportContent>.',
	);
	private readonly _state = signal(initialBrnPopoverViewportState<BrnPopoverViewportNodes>());
	private readonly _frames = inject(ViewContainerRef).createComponent(BrnPopoverViewportFrames);
	private readonly _time = new BrnTimeExecutor<BrnPopoverViewportEvent<BrnPopoverViewportNodes>>({
		destroyRef: this._destroyRef,
		zone: this._zone,
		finished: (event) => {
			this._dispatch(event);
		},
	});

	public readonly template = computed(() => this._content()?.template ?? null);
	public readonly transitioning = computed(() => brnPopoverViewportTransitioning(this._state()));
	public readonly phase = computed(() => brnPopoverViewportMorphPhase(this._state()));
	public readonly previous = computed(() => brnPopoverViewportPrevious(this._state()));
	public readonly currents = computed(() => [{ key: brnPopoverViewportContentKey(this._state()) }]);
	protected readonly _direction = computed(() => brnPopoverViewportDirection(this._state()));
	protected readonly _instant = computed(() => brnPopoverInstantFor(this._popover.api.state(), this._rule));

	constructor() {
		if (this._popover.parts.content() === null) {
			throw new Error(
				brnPopoverFamilyMessage(
					'BrnPopover: brnPopoverViewport must be placed inside an element with brnPopoverContent.',
				),
			);
		}
		this._frames.setInput('viewport', this);
		this._element.append((this._frames.location as ElementRef<HTMLElement>).nativeElement);
		this._destroyRef.onDestroy(this._popover.parts.registerViewport(this));
	}

	ngAfterContentInit(): void {
		if (this._content() === undefined) throw new Error(this._untemplated);
	}

	ngDoCheck(): void {
		this._dispatch({ type: 'payload-observed', payload: this._popover.owner().payload() });
	}

	public ownerChanged(change: BrnPopoverOwnerChange): void {
		switch (change.kind) {
			case 'moved': {
				this._dispatch(this._shown(change.to));
				return;
			}
			case 'renamed': {
				this._dispatch({ type: 'trigger-renamed', from: change.from, to: change.to });
				return;
			}
			case 'unowned-open': {
				this._dispatch({ type: 'owner-lost' });
				return;
			}
			case 'closing': {
				this._dispatch({ type: 'popup-closing' });
				return;
			}
			case 'closed': {
				this._dispatch({ type: 'popup-closed' });
				return;
			}
		}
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
		const current = this._currentElement();
		const popup = this._popover.parts.content();
		if (from === null || from === to || current === null || popup === null) return { kind: 'none' };
		return {
			kind: 'taken',
			previous: {
				snapshot: Array.from(current.childNodes, withoutIds),
				width: brnPx(popup.offsetWidth),
				height: brnPx(popup.offsetHeight),
			},
			points: pointsBetween(this._popover.parts.triggerElement(from), this._popover.parts.triggerElement(to)),
		};
	}

	private _dispatch(event: BrnPopoverViewportEvent<BrnPopoverViewportNodes>): void {
		const step = nextBrnPopoverViewportState(this._state(), event, VIEWPORT_CONTEXT);
		this._state.set(step.state);
		for (const command of step.commands) this._run(command);
	}

	private _run(command: BrnPopoverViewportCommand): void {
		switch (command.type) {
			case 'await-frame': {
				this._afterRender(() => {
					this._time.run({ type: 'after-frame', token: { type: 'frame-painted', run: command.run } });
				});
				return;
			}
			case 'await-animations': {
				this._afterRender(() => {
					this._time.run({
						type: 'after-animations',
						element: () => this._currentElement(),
						token: { type: 'animations-finished', run: command.run },
					});
				});
				return;
			}
		}
	}

	private _currentElement(): HTMLElement | null {
		return this._frames.instance.current()?.nativeElement ?? null;
	}

	private _afterRender(write: () => void): void {
		afterNextRender({ write }, { injector: this._injector });
	}
}
