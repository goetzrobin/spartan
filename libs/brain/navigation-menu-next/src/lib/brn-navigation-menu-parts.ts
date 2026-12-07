import type {
	BrnNavigationMenuItemRef,
	BrnNavigationMenuStop,
	BrnNavigationMenuViewportRef,
} from './brn-navigation-menu';
import {
	type BrnNavigationMenuSizeEvent,
	type BrnNavigationMenuSizeState,
	initialBrnNavigationMenuSize,
	nextBrnNavigationMenuSize,
} from './model/brn-navigation-menu-size';

export interface BrnNavigationMenuParts {
	readonly items: readonly BrnNavigationMenuItemRef[];
	readonly stops: readonly BrnNavigationMenuStop[];
	readonly viewports: readonly BrnNavigationMenuViewportRef[];
	readonly size: BrnNavigationMenuSizeState;
}

export function brnNavigationMenuNoParts(): BrnNavigationMenuParts {
	return { items: [], stops: [], viewports: [], size: initialBrnNavigationMenuSize() };
}

export function brnNavigationMenuMeasured(
	parts: BrnNavigationMenuParts,
	event: BrnNavigationMenuSizeEvent,
): BrnNavigationMenuParts {
	return { ...parts, size: nextBrnNavigationMenuSize(parts.size, event) };
}
