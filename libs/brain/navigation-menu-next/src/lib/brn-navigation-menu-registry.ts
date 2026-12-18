import { computed } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type {
	BrnNavigationMenuItemRef,
	BrnNavigationMenuStop,
	BrnNavigationMenuViewportRef,
} from './brn-navigation-menu';
import {
	type BrnNavigationMenuEntries,
	type BrnNavigationMenuRegistryEvent,
	emptyBrnNavigationMenuEntries,
	nextBrnNavigationMenuRegistry,
} from './model/brn-navigation-menu-registry-model';

export interface BrnNavigationMenuContentRef {
	readonly panel: BrnNavigationMenuItemRef;
	readonly element: HTMLElement;
}

type BrnRegistryEntries = BrnNavigationMenuEntries<
	BrnNavigationMenuItemRef,
	BrnNavigationMenuStop,
	BrnNavigationMenuViewportRef,
	BrnNavigationMenuContentRef
>;

type BrnRegistryEvent = BrnNavigationMenuRegistryEvent<
	BrnNavigationMenuItemRef,
	BrnNavigationMenuStop,
	BrnNavigationMenuViewportRef,
	BrnNavigationMenuContentRef
>;

export class BrnNavigationMenuRegistry {
	private readonly _program = brnProgram({
		initial: emptyBrnNavigationMenuEntries<
			BrnNavigationMenuItemRef,
			BrnNavigationMenuStop,
			BrnNavigationMenuViewportRef,
			BrnNavigationMenuContentRef
		>(),
		update: (state: BrnRegistryEntries, event: BrnRegistryEvent) => ({
			...nextBrnNavigationMenuRegistry(state, event),
			result: null,
		}),
		run: () => undefined,
	});

	public readonly items = computed(() => this._program.state().items);
	public readonly stops = computed(() => this._program.state().stops);
	public readonly keptHost = computed(() => this._program.state().viewports[0] ?? null);

	public registerItem(item: BrnNavigationMenuItemRef): () => void {
		this._program.send({ type: 'item-registered', item });
		return () => {
			this._program.send({ type: 'item-unregistered', item });
		};
	}

	public registerStop(stop: BrnNavigationMenuStop): () => void {
		this._program.send({ type: 'stop-registered', stop });
		return () => {
			this._program.send({ type: 'stop-unregistered', stop });
		};
	}

	public registerViewport(viewport: BrnNavigationMenuViewportRef): () => void {
		this._program.send({ type: 'viewport-registered', viewport });
		return () => {
			this._program.send({ type: 'viewport-unregistered', viewport });
		};
	}

	public registerContent(content: BrnNavigationMenuContentRef): () => void {
		this._program.send({ type: 'content-registered', content });
		return () => {
			this._program.send({ type: 'content-unregistered', content });
		};
	}

	public contentElement(panel: BrnNavigationMenuItemRef): HTMLElement | null {
		return this._program.state().contents.find((content) => content.panel === panel)?.element ?? null;
	}
}
