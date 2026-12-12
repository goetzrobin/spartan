import { computed, signal } from '@angular/core';
import type {
	BrnNavigationMenuItemRef,
	BrnNavigationMenuStop,
	BrnNavigationMenuViewportRef,
} from './brn-navigation-menu';

export interface BrnNavigationMenuContentRef {
	readonly panel: BrnNavigationMenuItemRef;
	readonly element: HTMLElement;
}

interface BrnNavigationMenuEntries {
	readonly items: readonly BrnNavigationMenuItemRef[];
	readonly stops: readonly BrnNavigationMenuStop[];
	readonly viewports: readonly BrnNavigationMenuViewportRef[];
	readonly contents: readonly BrnNavigationMenuContentRef[];
}

type BrnNavigationMenuEntryList = keyof BrnNavigationMenuEntries;

export class BrnNavigationMenuRegistry {
	private readonly _entries = signal<BrnNavigationMenuEntries>({ items: [], stops: [], viewports: [], contents: [] });

	public readonly items = computed(() => this._entries().items);
	public readonly stops = computed(() => this._entries().stops);
	public readonly keptHost = computed(() => this._entries().viewports[0] ?? null);

	public registerItem(item: BrnNavigationMenuItemRef): () => void {
		return this._add('items', item);
	}

	public registerStop(stop: BrnNavigationMenuStop): () => void {
		return this._add('stops', stop);
	}

	public registerViewport(viewport: BrnNavigationMenuViewportRef): () => void {
		return this._add('viewports', viewport);
	}

	public registerContent(content: BrnNavigationMenuContentRef): () => void {
		return this._add('contents', content);
	}

	public contentElement(panel: BrnNavigationMenuItemRef): HTMLElement | null {
		return this._entries().contents.find((content) => content.panel === panel)?.element ?? null;
	}

	private _add<K extends BrnNavigationMenuEntryList>(list: K, entry: BrnNavigationMenuEntries[K][number]): () => void {
		this._entries.update((entries) => ({ ...entries, [list]: [...entries[list], entry] }));
		return () => {
			this._entries.update((entries) => ({
				...entries,
				[list]: entries[list].filter((other: BrnNavigationMenuEntries[K][number]) => other !== entry),
			}));
		};
	}
}
