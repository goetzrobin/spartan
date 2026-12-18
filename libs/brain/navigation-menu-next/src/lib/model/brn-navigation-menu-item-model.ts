import type { BrnPointerType } from '@spartan-ng/brain/core';

export interface BrnNavigationMenuItemState<T, C> {
	readonly kind: 'live';
	readonly trigger: T | null;
	readonly content: C | null;
	readonly pointer: BrnPointerType;
}

export type BrnNavigationMenuItemEvent<T, C> =
	| { readonly type: 'trigger-attached'; readonly trigger: T }
	| { readonly type: 'trigger-detached'; readonly trigger: T }
	| { readonly type: 'content-attached'; readonly content: C }
	| { readonly type: 'content-detached'; readonly content: C }
	| { readonly type: 'trigger-pointer-down'; readonly pointer: BrnPointerType };

export type BrnNavigationMenuItemOutsideEvent = never;

export interface BrnNavigationMenuItemStep<T, C> {
	readonly state: BrnNavigationMenuItemState<T, C>;
	readonly commands: readonly never[];
}

export function initialBrnNavigationMenuItem<T, C>(): BrnNavigationMenuItemState<T, C> {
	return { kind: 'live', trigger: null, content: null, pointer: 'mouse' };
}

function itemAfter<T, C>(
	state: BrnNavigationMenuItemState<T, C>,
	event: BrnNavigationMenuItemEvent<T, C>,
): BrnNavigationMenuItemState<T, C> {
	switch (event.type) {
		case 'trigger-attached': {
			return { ...state, trigger: event.trigger };
		}
		case 'trigger-detached': {
			return state.trigger === event.trigger ? { ...state, trigger: null } : state;
		}
		case 'content-attached': {
			return { ...state, content: event.content };
		}
		case 'content-detached': {
			return state.content === event.content ? { ...state, content: null } : state;
		}
		case 'trigger-pointer-down': {
			return { ...state, pointer: event.pointer };
		}
	}
}

export function nextBrnNavigationMenuItem<T, C>(
	state: BrnNavigationMenuItemState<T, C>,
	event: BrnNavigationMenuItemEvent<T, C>,
): BrnNavigationMenuItemStep<T, C> {
	return { state: itemAfter(state, event), commands: [] };
}
