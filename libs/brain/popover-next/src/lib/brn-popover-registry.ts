import { type Signal, computed, signal } from '@angular/core';
import type { BrnPopoverHandle } from './brn-popover-handle';
import type { BrnAnchor } from './brn-popover-virtual-anchor';
import type {
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnTriggerId,
	BrnTriggerPress,
	BrnTriggerTarget,
} from './model/brn-popover-model';
import type { BrnPopoverOwnerChange } from './model/brn-popover-owner-change';

export interface BrnPopoverViewportRef {
	ownerChanged(change: BrnPopoverOwnerChange): void;
	payloadChanged(trigger: BrnTriggerId): void;
}

type BrnPopoverSurfaceParts =
	| { readonly kind: 'none' }
	| { readonly kind: 'registered'; readonly content: HTMLElement; readonly contentId: Signal<string | undefined> };

function surfaceContent(surface: BrnPopoverSurfaceParts): HTMLElement | null {
	switch (surface.kind) {
		case 'none': {
			return null;
		}
		case 'registered': {
			return surface.content;
		}
	}
}

function surfaceContentId(surface: BrnPopoverSurfaceParts): string | undefined {
	switch (surface.kind) {
		case 'none': {
			return undefined;
		}
		case 'registered': {
			return surface.contentId();
		}
	}
}

export type BrnPopoverPartEvent = Extract<
	BrnPopoverEvent,
	{ type: 'close-parts-changed' | 'content-removed' | 'content-replaced' | 'portal-registered' }
>;

export interface BrnPopoverPortalRef {
	mount(close: () => void): void;
	unmount(): void;
}

export class BrnPopoverRegistry {
	private readonly _surface = signal<BrnPopoverSurfaceParts>({ kind: 'none' });
	private readonly _viewport = signal<BrnPopoverViewportRef | null>(null);
	private readonly _titles = signal<readonly Signal<string>[]>([]);
	private readonly _descriptions = signal<readonly Signal<string>[]>([]);
	private readonly _closeParts = signal(0);
	private readonly _arrow = signal<HTMLElement | null>(null);
	private _portal: BrnPopoverPortalRef | null = null;

	public readonly anchor = signal<BrnAnchor | null>(null);
	public readonly cutout = signal<HTMLElement | null>(null);
	public readonly content = computed(() => surfaceContent(this._surface()));
	public readonly ownContentId = computed(() => surfaceContentId(this._surface()));
	public readonly viewport = this._viewport.asReadonly();
	public readonly arrow = this._arrow.asReadonly();
	public readonly titleId = computed(() => this._titles().at(-1)?.() ?? null);
	public readonly descriptionId = computed(() => this._descriptions().at(-1)?.() ?? null);
	public readonly hasClosePart = computed(() => this._closeParts() > 0);
	public readonly disabledTriggers = computed(
		() => new Set([...this._handle().triggers()].filter(([, entry]) => entry.disabled()).map(([id]) => id)),
	);

	public readonly triggerPresses = computed(() => {
		const presses = new Map<BrnTriggerId, BrnTriggerPress>();
		for (const [id, entry] of this._handle().triggers()) presses.set(id, entry.press());
		return presses;
	});

	constructor(
		private readonly _handle: () => BrnPopoverHandle,
		private readonly _defer: (event: () => BrnPopoverPartEvent) => void,
	) {}

	public triggerSettings(): Pick<BrnPopoverContext, 'disabledTriggers' | 'triggerPress'> {
		return { disabledTriggers: this.disabledTriggers(), triggerPress: this.triggerPresses() };
	}

	public portal(): BrnPopoverPortalRef | null {
		return this._portal;
	}

	public triggerTarget(trigger: BrnTriggerId | null): BrnTriggerTarget {
		if (trigger === null) return { kind: 'none' };
		return { kind: this.triggerElement(trigger) === null ? 'unmounted' : 'mounted', trigger };
	}

	public triggerElement(trigger: BrnTriggerId | null): HTMLElement | null {
		const triggers = this._handle().triggers();
		if (trigger !== null) return triggers.get(trigger)?.element ?? null;
		const [first] = triggers.values();
		return first?.element ?? null;
	}

	public closeDelayOf(trigger: BrnTriggerId | null): number {
		if (trigger === null) return 0;
		const entry = this._handle().triggers().get(trigger);
		return entry === undefined ? 0 : entry.closeDelay();
	}

	public triggerAt(node: EventTarget | null): BrnTriggerId | null {
		if (!(node instanceof Node)) return null;
		let found: { id: BrnTriggerId; element: HTMLElement } | null = null;
		for (const [id, entry] of this._handle().triggers()) {
			if (!entry.element.contains(node)) continue;
			if (found === null || found.element.contains(entry.element)) found = { id, element: entry.element };
		}
		return found === null ? null : found.id;
	}

	public soleTrigger(): BrnTriggerId | undefined {
		const ids = [...this._handle().triggers().keys()];
		return ids.length === 1 ? ids[0] : undefined;
	}

	public triggerElements(): HTMLElement[] {
		return [...this._handle().triggers().values()].map((entry) => entry.element);
	}

	public registerArrow(element: HTMLElement): () => void {
		this._arrow.set(element);
		return () => {
			this._arrow.set(null);
		};
	}

	public registerContent(element: HTMLElement, id: Signal<string | undefined>): () => void {
		this._surface.set({ kind: 'registered', content: element, contentId: id });
		return () => {
			this._surface.set({ kind: 'none' });
		};
	}

	public registerViewport(viewport: BrnPopoverViewportRef): () => void {
		if (this._viewport() !== null) throw new Error('BrnPopover: a popover takes one viewport.');
		this._viewport.set(viewport);
		return () => {
			this._viewport.set(null);
		};
	}

	public registerPortal(portal: BrnPopoverPortalRef): () => void {
		if (this._portal !== null) throw new Error('BrnPopover: a popover takes one *brnPopoverPortal.');
		this._portal = portal;
		this._defer(() => ({ type: 'portal-registered' }));
		return () => {
			this._portal = null;
		};
	}

	public contentGone(): void {
		this._defer(() => ({ type: this._portal === null ? 'content-removed' : 'content-replaced' }));
	}

	public registerTitle(id: Signal<string>): () => void {
		this._titles.update((ids) => [...ids, id]);
		return () => {
			this._titles.update((ids) => ids.filter((other) => other !== id));
		};
	}

	public registerDescription(id: Signal<string>): () => void {
		this._descriptions.update((ids) => [...ids, id]);
		return () => {
			this._descriptions.update((ids) => ids.filter((other) => other !== id));
		};
	}

	public registerClose(): () => void {
		this._closeParts.update((count) => count + 1);
		this._defer(() => ({ type: 'close-parts-changed' }));
		return () => {
			this._closeParts.update((count) => count - 1);
			this._defer(() => ({ type: 'close-parts-changed' }));
		};
	}
}
