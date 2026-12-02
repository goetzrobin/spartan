import { type Signal, computed, signal } from '@angular/core';
import type { BrnTriggerId } from './model/brn-popover-model';

export interface BrnPopoverPortalRef {
	mount(close: () => void): void;
	unmount(): void;
}

interface TriggerEntry {
	readonly element: HTMLElement;
	readonly disabled: () => boolean;
}

export class BrnPopoverRegistry {
	private readonly _triggers = signal<ReadonlyMap<BrnTriggerId, TriggerEntry>>(new Map());
	private readonly _content = signal<HTMLElement | null>(null);
	private readonly _contentId = signal<Signal<string | undefined> | null>(null);
	private readonly _titleId = signal<string | null>(null);
	private readonly _descriptionId = signal<string | null>(null);
	private readonly _closeParts = signal(0);
	private readonly _arrow = signal<HTMLElement | null>(null);
	private _portal: BrnPopoverPortalRef | null = null;

	public readonly content = this._content.asReadonly();
	public readonly ownContentId = computed(() => this._contentId()?.());
	public readonly arrow = this._arrow.asReadonly();
	public readonly titleId = this._titleId.asReadonly();
	public readonly descriptionId = this._descriptionId.asReadonly();
	public readonly hasClosePart = computed(() => this._closeParts() > 0);
	public readonly disabledTriggers = computed(
		() => new Set([...this._triggers()].filter(([, entry]) => entry.disabled()).map(([id]) => id)),
	);

	constructor(
		private readonly _onTriggerRemoved: (trigger: BrnTriggerId) => void,
		private readonly _onClosePartsChanged: () => void,
	) {}

	public portal(): BrnPopoverPortalRef | null {
		return this._portal;
	}

	public triggerElement(trigger: BrnTriggerId | null): HTMLElement | null {
		const triggers = this._triggers();
		if (trigger !== null) return triggers.get(trigger)?.element ?? null;
		const [first] = triggers.values();
		return first?.element ?? null;
	}

	public triggerElements(): HTMLElement[] {
		return [...this._triggers().values()].map((entry) => entry.element);
	}

	public registerTrigger(id: BrnTriggerId, element: HTMLElement, disabled: () => boolean): () => void {
		if (this._triggers().has(id)) throw new Error(`BrnPopover: two triggers use the id "${id}".`);
		this._triggers.update((triggers) => new Map(triggers).set(id, { element, disabled }));
		return () => {
			this._triggers.update((triggers) => {
				const next = new Map(triggers);
				next.delete(id);
				return next;
			});
			this._onTriggerRemoved(id);
		};
	}

	public registerArrow(element: HTMLElement): () => void {
		this._arrow.set(element);
		return () => {
			this._arrow.set(null);
		};
	}

	public registerContent(element: HTMLElement, id: Signal<string | undefined>): () => void {
		this._content.set(element);
		this._contentId.set(id);
		return () => {
			this._content.set(null);
			this._contentId.set(null);
		};
	}

	public registerPortal(portal: BrnPopoverPortalRef): () => void {
		if (this._portal !== null) throw new Error('BrnPopover: a popover takes one *brnPopoverPortal.');
		this._portal = portal;
		return () => {
			this._portal = null;
		};
	}

	public registerTitle(id: string): () => void {
		this._titleId.set(id);
		return () => {
			this._titleId.set(null);
		};
	}

	public registerDescription(id: string): () => void {
		this._descriptionId.set(id);
		return () => {
			this._descriptionId.set(null);
		};
	}

	public registerClose(): () => void {
		this._closeParts.update((count) => count + 1);
		this._onClosePartsChanged();
		return () => {
			this._closeParts.update((count) => count - 1);
			this._onClosePartsChanged();
		};
	}
}
