import { NgTemplateOutlet } from '@angular/common';
import {
	type AfterContentInit,
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	ElementRef,
	Injector,
	NgZone,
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
import { type BrnTimeCommand, BrnTimeExecutor, type BrnTransitionPhase, brnPx } from '@spartan-ng/brain/core';
import { injectBrnPopoverInstantRule } from './brn-popover-instant-rule';
import { brnPopoverFamilyMessage, injectBrnPopoverParent } from './brn-popover-parent';
import {
	brnPopoverViewportForSnapshot,
	brnPopoverViewportPointsBetween,
	brnPopoverViewportStill,
} from './brn-popover-viewport-dom';
import { type BrnPopoverViewportNodes, BrnPopoverViewportSnapshot } from './brn-popover-viewport-snapshot';
import { brnPopoverInstant } from './model/brn-popover-derived';
import type { BrnTriggerId } from './model/brn-popover-model';
import type { BrnPopoverOwnerChange } from './model/brn-popover-owner-change';
import { BRN_POPOVER_AUTO_RESIZE } from './model/brn-popover-size';
import {
	type BrnPopoverViewportCaptured,
	type BrnPopoverViewportCommand,
	type BrnPopoverViewportContext,
	type BrnPopoverViewportEvent,
	type BrnPopoverViewportPrevious,
	type BrnPopoverViewportPreviousPayload,
	brnPopoverViewportFrameEnded,
	brnPopoverViewportWaitEnded,
	initialBrnPopoverViewportState,
} from './model/brn-popover-viewport';
import {
	brnPopoverViewportContentKey,
	brnPopoverViewportDirection,
	brnPopoverViewportMorphPhase,
	brnPopoverViewportPrevious,
	brnPopoverViewportShowing,
	brnPopoverViewportTransitioning,
} from './model/brn-popover-viewport-derived';
import { nextBrnPopoverViewportState } from './model/brn-popover-viewport-steps';

const BRN_VIEWPORT_ACTIVATION_TOLERANCE = brnPx(5);
const VIEWPORT_CONTEXT: BrnPopoverViewportContext = { activationTolerance: BRN_VIEWPORT_ACTIVATION_TOLERANCE };

type BrnViewportWait = Exclude<BrnTimeCommand<number>, { readonly type: 'after-delay' }>;

@Component({
	selector: 'brn-popover-viewport-frames',
	imports: [NgTemplateOutlet, BrnPopoverViewportSnapshot],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[style.display]': '"contents"' },
	template: `
		@if (previous(); as previous) {
			<div
				#previous
				data-previous
				inert
				[brnPopoverViewportSnapshot]="previous.snapshot"
				[style.position]="'absolute'"
				[style.--popup-width.px]="previous.width"
				[style.--popup-height.px]="previous.height"
				[attr.data-ending-style]="phase() === 'ending' ? '' : null"
			></div>
		}
		@for (current of _keys(); track current) {
			<div data-current [attr.data-starting-style]="phase() === 'starting' ? '' : null" #current>
				<ng-container [ngTemplateOutlet]="template()" />
			</div>
		}
	`,
})
export class BrnPopoverViewportFrames {
	public readonly template = input.required<TemplateRef<unknown>>();
	public readonly previous = input.required<BrnPopoverViewportPrevious<BrnPopoverViewportNodes> | null>();
	public readonly phase = input.required<BrnTransitionPhase | null>();
	public readonly key = input.required<number>();
	protected readonly _keys = computed(() => [this.key()]);
	public readonly current = viewChild<ElementRef<HTMLElement>>('current');
	public readonly previousFrame = viewChild<ElementRef<HTMLElement>>('previous');
}

const INITIAL_KEY = brnPopoverViewportContentKey(initialBrnPopoverViewportState());

@Directive({ selector: '[brnPopoverViewportContent]' })
export class BrnPopoverViewportContent {
	public readonly frames = inject(ViewContainerRef).createComponent(BrnPopoverViewportFrames);

	constructor() {
		this.frames.setInput('template', inject<TemplateRef<unknown>>(TemplateRef));
		this.frames.setInput('previous', null);
		this.frames.setInput('phase', null);
		this.frames.setInput('key', INITIAL_KEY);
	}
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
export class BrnPopoverViewport implements AfterContentInit {
	private readonly _popover = injectBrnPopoverParent('brnPopoverViewport');
	private readonly _rule = injectBrnPopoverInstantRule();
	private readonly _injector = inject(Injector);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _content = contentChild(BrnPopoverViewportContent);
	private readonly _untemplated = brnPopoverFamilyMessage(
		'BrnPopover: brnPopoverViewport needs its content in an <ng-template brnPopoverViewportContent>. ' +
			'The viewport renders its content again when it changes. ' +
			'Fix: wrap the viewport content in `<ng-template brnPopoverViewportContent>`.',
	);
	private readonly _state = signal(initialBrnPopoverViewportState<BrnPopoverViewportNodes>());
	private readonly _time = new BrnTimeExecutor<BrnViewportWait>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			switch (ended.command) {
				case 'after-frame': {
					this._dispatch(brnPopoverViewportFrameEnded(ended.token, ended.outcome));
					return;
				}
				case 'after-animations': {
					this._dispatch(brnPopoverViewportWaitEnded(ended.token, ended.outcome));
					return;
				}
			}
		},
	});

	public readonly transitioning = computed(() => brnPopoverViewportTransitioning(this._state()));
	public readonly phase = computed(() => brnPopoverViewportMorphPhase(this._state()));
	protected readonly _direction = computed(() => brnPopoverViewportDirection(this._state()));
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state(), this._rule));

	constructor() {
		if (this._popover.parts.content() === null) {
			throw new Error(
				brnPopoverFamilyMessage(
					'BrnPopover: brnPopoverViewport must be placed inside an element with brnPopoverContent. ' +
						'The viewport sizes the content it is placed in. ' +
						'Fix: move `brnPopoverViewport` inside the element with `brnPopoverContent`.',
				),
			);
		}
		this._destroyRef.onDestroy(
			this._popover.parts.registerViewport({
				sizing: BRN_POPOVER_AUTO_RESIZE,
				measuring: () => this._still(),
				ownerChanged: (change) => {
					this._ownerChanged(change);
				},
				payloadChanged: (trigger) => {
					this._payloadChanged(trigger);
				},
			}),
		);
	}

	ngAfterContentInit(): void {
		if (this._content() === undefined) throw new Error(this._untemplated);
		this._render();
	}

	private _ownerChanged(change: BrnPopoverOwnerChange): void {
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

	private _payloadChanged(trigger: BrnTriggerId): void {
		const entry = this._popover.owner().triggers().get(trigger);
		if (entry === undefined) return;
		this._dispatch({ type: 'payload-changed', trigger, payload: entry.payload() });
	}

	private _shown(trigger: BrnTriggerId): BrnPopoverViewportEvent<BrnPopoverViewportNodes> {
		const owner = this._popover.owner();
		const entry = owner.triggers().get(trigger);
		const from = brnPopoverViewportShowing(this._state());
		return {
			type: 'trigger-shown',
			trigger,
			payload: entry === undefined ? owner.payload() : entry.payload(),
			previousPayload: this._payloadOf(from),
			captured: this._capture(from, trigger),
		};
	}

	private _payloadOf(trigger: BrnTriggerId | null): BrnPopoverViewportPreviousPayload {
		const entry = trigger === null ? undefined : this._popover.owner().triggers().get(trigger);
		return entry === undefined ? { kind: 'unknown' } : { kind: 'known', payload: entry.payload() };
	}

	private _capture(from: BrnTriggerId | null, to: BrnTriggerId): BrnPopoverViewportCaptured<BrnPopoverViewportNodes> {
		const current = this._currentElement();
		const popup = this._popover.parts.content();
		if (from === null || from === to || current === null || popup === null) return { kind: 'none' };
		return {
			kind: 'taken',
			previous: {
				snapshot: Array.from(current.childNodes, brnPopoverViewportForSnapshot),
				width: brnPx(popup.offsetWidth),
				height: brnPx(popup.offsetHeight),
			},
			points: brnPopoverViewportPointsBetween(
				this._popover.parts.triggerElement(from),
				this._popover.parts.triggerElement(to),
			),
		};
	}

	private _dispatch(event: BrnPopoverViewportEvent<BrnPopoverViewportNodes>): void {
		const step = nextBrnPopoverViewportState(this._state(), event, VIEWPORT_CONTEXT);
		this._state.set(step.state);
		this._render();
		for (const command of step.commands) this._run(command);
	}

	private _render(): void {
		const frames = this._content()?.frames;
		if (frames === undefined) return;
		const state = this._state();
		frames.setInput('previous', brnPopoverViewportPrevious(state));
		frames.setInput('phase', brnPopoverViewportMorphPhase(state));
		frames.setInput('key', brnPopoverViewportContentKey(state));
	}

	private _run(command: BrnPopoverViewportCommand): void {
		switch (command.type) {
			case 'await-frame': {
				this._afterRender(() => {
					this._time.run({ type: 'after-frame', token: command.run });
				});
				return;
			}
			case 'await-animations': {
				this._afterRender(() => {
					this._time.run({ type: 'after-animations', element: this._currentElement(), token: command.run });
				});
				return;
			}
		}
	}

	private _currentElement(): HTMLElement | null {
		return this._content()?.frames.instance.current()?.nativeElement ?? null;
	}

	private _still(): () => void {
		const previous = this._content()?.frames.instance.previousFrame()?.nativeElement ?? null;
		return brnPopoverViewportStill(this._currentElement(), previous);
	}

	private _afterRender(write: () => void): void {
		afterNextRender({ write }, { injector: this._injector });
	}
}

export { BrnPopoverViewportSnapshot, type BrnPopoverViewportNodes } from './brn-popover-viewport-snapshot';
