import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	ElementRef,
	Injector,
	afterNextRender,
	afterRenderEffect,
	computed,
	inject,
	input,
	signal,
	untracked,
	viewChild,
} from '@angular/core';
import { getActiveElementAnimations, injectElementSize, waitForAnimations } from '@spartan-ng/brain/core';
import { BrnPopover, type BrnTriggerId, brnPopoverInstant } from '@spartan-ng/brain/popover-next';
import { BrnHoverCardContent } from './brn-hover-card-parts';
import {
	type BrnHoverCardPoint,
	type BrnHoverCardViewportCommand,
	type BrnHoverCardViewportEvent,
	brnHoverCardActivationDirection,
	brnHoverCardContentKey,
	brnHoverCardViewportView,
	initialBrnHoverCardViewportState,
	nextBrnHoverCardViewportState,
} from './model/brn-hover-card-viewport';

type BrnHoverCardSnapshot = readonly Node[];

function centerOf(element: HTMLElement): BrnHoverCardPoint {
	const rect = element.getBoundingClientRect();
	return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function sameShown(
	a: { readonly trigger: BrnTriggerId; readonly payload: unknown } | null,
	b: { readonly trigger: BrnTriggerId; readonly payload: unknown } | null,
): boolean {
	return a === b || (a !== null && b !== null && a.trigger === b.trigger && a.payload === b.payload);
}

@Directive({ selector: '[brnHoverCardViewportSnapshot]' })
export class BrnHoverCardViewportSnapshot {
	public readonly snapshot = input.required<BrnHoverCardSnapshot>({ alias: 'brnHoverCardViewportSnapshot' });

	constructor() {
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		afterRenderEffect({
			write: () => {
				element.replaceChildren(...this.snapshot().map((node) => node.cloneNode(true)));
			},
		});
	}
}

@Component({
	selector: '[brnHoverCardViewport],brn-hover-card-viewport',
	exportAs: 'brnHoverCardViewport',
	imports: [BrnHoverCardViewportSnapshot],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"block"',
		'[style.position]': '"relative"',
		'[attr.data-transitioning]': '_view().kind === "morph" ? "" : null',
		'[attr.data-activation-direction]': '_direction()',
		'[attr.data-instant]': '_instant()',
	},
	template: `
		@let view = _view();
		@if (view.kind === 'morph') {
			<div
				data-previous
				inert
				[brnHoverCardViewportSnapshot]="view.previous.snapshot"
				[style.position]="'absolute'"
				[style.--popup-width.px]="view.previous.size.width"
				[style.--popup-height.px]="view.previous.size.height"
				[attr.data-ending-style]="view.phase === 'ending' ? '' : null"
			></div>
		}
		@for (key of _keys(); track key) {
			<div #current data-current [attr.data-starting-style]="_starting() ? '' : null">
				<ng-content />
			</div>
		}
	`,
})
export class BrnHoverCardViewport {
	private readonly _content = inject(BrnHoverCardContent, { optional: true });
	private readonly _popover = inject(BrnPopover);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _store = signal(initialBrnHoverCardViewportState<BrnHoverCardSnapshot>());
	private readonly _current = viewChild<ElementRef<HTMLElement>>('current');

	private readonly _openShown = computed(
		() => {
			const state = this._popover.api.state();
			if (state.kind !== 'open' || state.owner.trigger === null) return null;
			return { trigger: state.owner.trigger, payload: this._popover.owner().payload() };
		},
		{ equal: sameShown },
	);
	private readonly _anchorTrigger = computed(() => {
		const state = this._popover.api.state();
		return state.kind === 'open' || state.kind === 'closing' ? state.owner.trigger : null;
	});

	protected readonly _view = computed(() =>
		brnHoverCardViewportView(this._store(), this._openShown()?.trigger ?? null),
	);
	protected readonly _starting = computed(() => {
		const view = this._view();
		return view.kind === 'morph' && view.phase === 'starting';
	});
	protected readonly _keys = computed(() => [brnHoverCardContentKey(this._store(), this._anchorTrigger())]);
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state()));
	protected readonly _direction = computed(() => {
		const state = this._popover.api.state();
		if (state.kind !== 'open' || state.switchedFrom === null || state.owner.trigger === null) return null;
		const from = this._popover.parts.triggerElement(state.switchedFrom);
		const to = this._popover.parts.triggerElement(state.owner.trigger);
		if (from === null || to === null) return null;
		return brnHoverCardActivationDirection(centerOf(from), centerOf(to));
	});

	constructor() {
		if (this._content === null) {
			throw new Error('BrnHoverCard: brnHoverCardViewport must be placed inside an element with brnHoverCardContent.');
		}
		inject(DestroyRef).onDestroy(this._content.measure(injectElementSize()));
		afterRenderEffect({
			read: () => {
				const shown = this._openShown();
				const current = this._current()?.nativeElement ?? null;
				const popup = this._popover.parts.content();
				untracked(() => {
					this._observe(shown, current, popup);
				});
			},
		});
	}

	private _observe(
		shown: { readonly trigger: BrnTriggerId; readonly payload: unknown } | null,
		current: HTMLElement | null,
		popup: HTMLElement | null,
	): void {
		if (shown === null) {
			this._dispatch({ type: 'content-closed' });
			return;
		}
		if (current === null || popup === null) return;
		this._dispatch({
			type: 'content-rendered',
			trigger: shown.trigger,
			payload: shown.payload,
			snapshot: Array.from(current.childNodes, (node) => node.cloneNode(true)),
			size: { width: popup.offsetWidth, height: popup.offsetHeight },
		});
	}

	private _dispatch(event: BrnHoverCardViewportEvent<BrnHoverCardSnapshot>): void {
		const step = nextBrnHoverCardViewportState(this._store(), event);
		this._store.set(step.state);
		for (const command of step.commands) this._run(command);
	}

	private _run(command: BrnHoverCardViewportCommand): void {
		switch (command.type) {
			case 'commit-starting-style': {
				afterNextRender(
					{
						read: () => {
							const current = this._current()?.nativeElement;
							if (current !== undefined) getComputedStyle(current).getPropertyValue('transform');
							this._dispatch({ type: 'starting-style-committed', morph: command.morph });
						},
					},
					{ injector: this._injector },
				);
				return;
			}
			case 'await-animations': {
				afterNextRender(
					{
						read: () => {
							const containers = Array.from(this._element.children).filter(
								(child): child is HTMLElement => child instanceof HTMLElement,
							);
							void waitForAnimations(getActiveElementAnimations(containers)).then(() => {
								this._dispatch({ type: 'animations-finished', morph: command.morph });
							});
						},
					},
					{ injector: this._injector },
				);
				return;
			}
		}
	}
}
