export interface BrnNavigationMenuEntries<I, S, V, C> {
	readonly kind: 'live';
	readonly items: readonly I[];
	readonly stops: readonly S[];
	readonly viewports: readonly V[];
	readonly contents: readonly C[];
}

export type BrnNavigationMenuRegistryEvent<I, S, V, C> =
	| { readonly type: 'item-registered'; readonly item: I }
	| { readonly type: 'item-unregistered'; readonly item: I }
	| { readonly type: 'stop-registered'; readonly stop: S }
	| { readonly type: 'stop-unregistered'; readonly stop: S }
	| { readonly type: 'viewport-registered'; readonly viewport: V }
	| { readonly type: 'viewport-unregistered'; readonly viewport: V }
	| { readonly type: 'content-registered'; readonly content: C }
	| { readonly type: 'content-unregistered'; readonly content: C };

export type BrnNavigationMenuRegistryOutsideEvent = never;

export interface BrnNavigationMenuRegistryStep<I, S, V, C> {
	readonly state: BrnNavigationMenuEntries<I, S, V, C>;
	readonly commands: readonly never[];
}

export function emptyBrnNavigationMenuEntries<I, S, V, C>(): BrnNavigationMenuEntries<I, S, V, C> {
	return { kind: 'live', items: [], stops: [], viewports: [], contents: [] };
}

function added<T>(list: readonly T[], entry: T): readonly T[] {
	return list.includes(entry) ? list : [...list, entry];
}

function removed<T>(list: readonly T[], entry: T): readonly T[] {
	return list.filter((other) => other !== entry);
}

function entriesAfter<I, S, V, C>(
	state: BrnNavigationMenuEntries<I, S, V, C>,
	event: BrnNavigationMenuRegistryEvent<I, S, V, C>,
): BrnNavigationMenuEntries<I, S, V, C> {
	switch (event.type) {
		case 'item-registered': {
			return { ...state, items: added(state.items, event.item) };
		}
		case 'item-unregistered': {
			return { ...state, items: removed(state.items, event.item) };
		}
		case 'stop-registered': {
			return { ...state, stops: added(state.stops, event.stop) };
		}
		case 'stop-unregistered': {
			return { ...state, stops: removed(state.stops, event.stop) };
		}
		case 'viewport-registered': {
			return { ...state, viewports: added(state.viewports, event.viewport) };
		}
		case 'viewport-unregistered': {
			return { ...state, viewports: removed(state.viewports, event.viewport) };
		}
		case 'content-registered': {
			return { ...state, contents: added(state.contents, event.content) };
		}
		case 'content-unregistered': {
			return { ...state, contents: removed(state.contents, event.content) };
		}
	}
}

export function nextBrnNavigationMenuRegistry<I, S, V, C>(
	state: BrnNavigationMenuEntries<I, S, V, C>,
	event: BrnNavigationMenuRegistryEvent<I, S, V, C>,
): BrnNavigationMenuRegistryStep<I, S, V, C> {
	return { state: entriesAfter(state, event), commands: [] };
}
