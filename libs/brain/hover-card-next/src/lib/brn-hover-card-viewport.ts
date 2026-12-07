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
	initialBrnHoverCardViewportState,
	nextBrnHoverCardViewportState,
} from './model/brn-hover-card-viewport';
import {
	brnHoverCardAnchorTrigger,
	brnHoverCardContentKey,
	brnHoverCardViewportDirection,
	brnHoverCardViewportView,
} from './model/brn-hover-card-viewport-view';

type BrnHoverCardSnapshot = readonly Node[];

function centerOf(element: HTMLElement): BrnHoverCardPoint {
	const rect = element.getBoundingClientRect();
	return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

interface BrnHoverCardOpenShown {
	readonly trigger: BrnTriggerId | null;
	readonly payload: unknown;
}

function sameShown(a: BrnHoverCardOpenShown | null, b: BrnHoverCardOpenShown | null): boolean {
	return a === b || (a !== null && b !== null && a.trigger === b.trigger && a.payload === b.payload);
}

function brnHoverCardViewportParents(
	content: BrnHoverCardContent | null,
	popover: BrnPopover | null,
): { readonly content: BrnHoverCardContent; readonly popover: BrnPopover } {
	if (content === null || popover === null) {
		throw new Error('BrnHoverCard: brnHoverCardViewport must be placed inside an element with brnHoverCardContent.');
	}
	return { content, popover };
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
	private readonly _parents = brnHoverCardViewportParents(
		inject(BrnHoverCardContent, { optional: true }),
		inject(BrnPopover, { optional: true }),
	);
	private readonly _content = this._parents.content;
	private readonly _popover = this._parents.popover;
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _size = injectElementSize();
	private readonly _store = signal(initialBrnHoverCardViewportState<BrnHoverCardSnapshot>());
	private readonly _current = viewChild<ElementRef<HTMLElement>>('current');

	private readonly _openShown = computed(
		() => {
			const state = this._popover.api.state();
			if (state.kind !== 'open') return null;
			return { trigger: brnHoverCardAnchorTrigger(state), payload: this._popover.owner().payload() };
		},
		{ equal: sameShown },
	);

	protected readonly _view = computed(() =>
		brnHoverCardViewportView(this._store(), this._openShown()?.trigger ?? null),
	);
	protected readonly _starting = computed(() => {
		const view = this._view();
		return view.kind === 'morph' && view.phase === 'starting';
	});
	protected readonly _keys = computed(() => [
		brnHoverCardContentKey(this._store(), brnHoverCardAnchorTrigger(this._popover.api.state())),
	]);
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state()));
	protected readonly _direction = computed(() => brnHoverCardViewportDirection(this._store()));

	constructor() {
		inject(DestroyRef).onDestroy(this._content.measure(this._size));
		afterRenderEffect({
			read: (onCleanup) => {
				const shown = this._openShown();
				const current = this._current()?.nativeElement ?? null;
				const popup = this._popover.parts.content();
				this._size();
				untracked(() => {
					this._observe(shown, current, popup);
				});
				if (shown === null || current === null || popup === null) return;
				const observer = new MutationObserver((records) => {
					if (records.some((record) => record.target !== current || record.type !== 'attributes')) {
						this._observe(shown, current, popup);
					}
				});
				observer.observe(current, { subtree: true, childList: true, characterData: true, attributes: true });
				onCleanup(() => {
					observer.disconnect();
				});
			},
		});
	}

	private _observe(shown: BrnHoverCardOpenShown | null, current: HTMLElement | null, popup: HTMLElement | null): void {
		if (shown === null) {
			this._dispatch({ type: 'content-closed' });
			return;
		}
		if (current === null || popup === null) return;
		const store = this._store();
		const previousTrigger = store.kind === 'empty' ? null : store.shown.trigger;
		this._dispatch({
			type: 'content-rendered',
			trigger: shown.trigger,
			center: this._centerOf(shown.trigger),
			previousCenter: this._centerOf(previousTrigger),
			payload: shown.payload,
			snapshot: Array.from(current.childNodes, (node) => node.cloneNode(true)),
			size: { width: popup.offsetWidth, height: popup.offsetHeight },
		});
	}

	private _centerOf(trigger: BrnTriggerId | null): BrnHoverCardPoint | null {
		const element = trigger === null ? null : this._popover.parts.triggerElement(trigger);
		return element === null ? null : centerOf(element);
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
