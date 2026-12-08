import { DestroyRef, Directive, Injector, NgZone, afterNextRender, computed, inject, signal } from '@angular/core';
import { brnPx } from '@spartan-ng/brain/core';
import {
	BrnPopover,
	type BrnPopoverOwnerChange,
	type BrnTriggerId,
	brnAfterAnimations,
	brnAfterFrame,
} from '@spartan-ng/brain/popover-next';
import {
	type BrnHoverCardCaptured,
	type BrnHoverCardPoint,
	type BrnHoverCardViewportCommand,
	type BrnHoverCardViewportEvent,
	initialBrnHoverCardViewportState,
	nextBrnHoverCardViewportState,
} from './model/brn-hover-card-viewport';

export type BrnHoverCardSnapshot = readonly Node[];

export interface BrnHoverCardViewportRef {
	current(): HTMLElement | null;
	previous(): HTMLElement | null;
}

interface BrnHoverCardViewParts {
	readonly viewport: BrnHoverCardViewportRef | null;
	readonly model: ReturnType<typeof initialBrnHoverCardViewportState<BrnHoverCardSnapshot>>;
}

function centerOf(element: HTMLElement | null): BrnHoverCardPoint | null {
	if (element === null) return null;
	const rect = element.getBoundingClientRect();
	return { x: brnPx(rect.left + rect.width / 2), y: brnPx(rect.top + rect.height / 2) };
}

@Directive({
	selector: '[brnHoverCard],brn-hover-card',
	exportAs: 'brnHoverCard',
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: [
				'open',
				'defaultOpen',
				'triggerId',
				'defaultTriggerId',
				'side',
				'align',
				'sideOffset',
				'alignOffset',
				'collisionPadding',
				'sideCollision',
				'alignCollision',
				'keepMounted',
				'handle',
				'anchor',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class BrnHoverCard {
	private readonly _popover = inject(BrnPopover);
	private readonly _injector = inject(Injector);
	private readonly _zone = inject(NgZone);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _view = signal<BrnHoverCardViewParts>({
		viewport: null,
		model: initialBrnHoverCardViewportState<BrnHoverCardSnapshot>(),
	});
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;
	public readonly viewport = computed(() => this._view().model);

	constructor() {
		this._popover.behavior.use({
			ownerChanged: (change) => {
				this._ownerChanged(change);
			},
		});
	}

	public attachViewport(viewport: BrnHoverCardViewportRef): () => void {
		if (this._view().viewport !== null) {
			throw new Error('BrnHoverCard: a hover card takes one brnHoverCardViewport.');
		}
		this._view.update((view) => ({ ...view, viewport }));
		return () => {
			this._view.update((view) => ({ ...view, viewport: null }));
		};
	}

	public currentMounted(): void {
		this._dispatch({ type: 'current-mounted' });
	}

	private _ownerChanged(change: BrnPopoverOwnerChange): void {
		const owner = this._popover.owner();
		const model = this._view().model;
		const from = model.showing ? model.shown : null;
		this._dispatch({
			type: 'shown-changed',
			to: change.to,
			open: this._popover.isOpen(),
			payload: owner.payload(),
			previousPayload: from === null ? null : (owner.triggers().get(from)?.payload() ?? null),
			captured: this._capture(from, change.to),
		});
	}

	private _capture(from: BrnTriggerId | null, to: BrnTriggerId | null): BrnHoverCardCaptured<BrnHoverCardSnapshot> {
		const current = this._view().viewport?.current() ?? null;
		const popup = this._popover.parts.content();
		if (from === null || to === null || from === to || current === null || popup === null) return { kind: 'none' };
		return {
			kind: 'taken',
			snapshot: Array.from(current.childNodes, (node) => node.cloneNode(true)),
			width: brnPx(popup.offsetWidth),
			height: brnPx(popup.offsetHeight),
			from: centerOf(this._popover.parts.triggerElement(from)),
			to: centerOf(this._popover.parts.triggerElement(to)),
		};
	}

	private _dispatch(event: BrnHoverCardViewportEvent<BrnHoverCardSnapshot>): void {
		const step = nextBrnHoverCardViewportState(this._view().model, event);
		this._view.update((view) => ({ ...view, model: step.state }));
		for (const command of step.commands) this._run(command);
	}

	private _run(command: BrnHoverCardViewportCommand): void {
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

	private _element(part: keyof BrnHoverCardViewportRef): () => HTMLElement | null {
		return () => this._view().viewport?.[part]() ?? null;
	}

	private _afterRender(write: () => void): void {
		afterNextRender({ write }, { injector: this._injector });
	}
}
