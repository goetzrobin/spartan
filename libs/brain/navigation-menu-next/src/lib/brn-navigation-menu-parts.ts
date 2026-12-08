import type {
	BrnNavigationMenuItemRef,
	BrnNavigationMenuStop,
	BrnNavigationMenuViewportRef,
} from './brn-navigation-menu';
import {
	type BrnNavigationMenuInstantCommand,
	type BrnNavigationMenuInstantEvent,
	type BrnNavigationMenuInstantState,
	initialBrnNavigationMenuInstant,
	nextBrnNavigationMenuInstant,
} from './model/brn-navigation-menu-instant';
import {
	type BrnNavigationMenuPanelsCommand,
	type BrnNavigationMenuPanelsEvent,
	type BrnNavigationMenuPanelsState,
	initialBrnNavigationMenuPanels,
	nextBrnNavigationMenuPanels,
} from './model/brn-navigation-menu-panels';
import {
	type BrnNavigationMenuSizeEvent,
	type BrnNavigationMenuSizeState,
	initialBrnNavigationMenuSize,
	nextBrnNavigationMenuSize,
} from './model/brn-navigation-menu-size';

export interface BrnNavigationMenuContentRef {
	readonly panel: BrnNavigationMenuItemRef;
	readonly element: HTMLElement;
}

export interface BrnNavigationMenuParts {
	readonly items: readonly BrnNavigationMenuItemRef[];
	readonly stops: readonly BrnNavigationMenuStop[];
	readonly viewports: readonly BrnNavigationMenuViewportRef[];
	readonly contents: readonly BrnNavigationMenuContentRef[];
	readonly size: BrnNavigationMenuSizeState;
	readonly panels: BrnNavigationMenuPanelsState<BrnNavigationMenuItemRef>;
	readonly instant: BrnNavigationMenuInstantState;
}

export interface BrnNavigationMenuPartsStep<C> {
	readonly parts: BrnNavigationMenuParts;
	readonly commands: readonly C[];
}

export function brnNavigationMenuNoParts(): BrnNavigationMenuParts {
	return {
		items: [],
		stops: [],
		viewports: [],
		contents: [],
		size: initialBrnNavigationMenuSize(),
		panels: initialBrnNavigationMenuPanels(),
		instant: initialBrnNavigationMenuInstant(),
	};
}

export function brnNavigationMenuMeasured(
	parts: BrnNavigationMenuParts,
	event: BrnNavigationMenuSizeEvent,
): BrnNavigationMenuParts {
	return { ...parts, size: nextBrnNavigationMenuSize(parts.size, event) };
}

export function brnNavigationMenuPanelsStep(
	parts: BrnNavigationMenuParts,
	event: BrnNavigationMenuPanelsEvent<BrnNavigationMenuItemRef>,
): BrnNavigationMenuPartsStep<BrnNavigationMenuPanelsCommand<BrnNavigationMenuItemRef>> {
	const step = nextBrnNavigationMenuPanels(parts.panels, event);
	return { parts: { ...parts, panels: step.state }, commands: step.commands };
}

export function brnNavigationMenuInstantStep(
	parts: BrnNavigationMenuParts,
	event: BrnNavigationMenuInstantEvent,
): BrnNavigationMenuPartsStep<BrnNavigationMenuInstantCommand> {
	const step = nextBrnNavigationMenuInstant(parts.instant, event);
	return { parts: { ...parts, instant: step.state }, commands: step.commands };
}

export function brnNavigationMenuContentElement(
	parts: BrnNavigationMenuParts,
	panel: BrnNavigationMenuItemRef,
): HTMLElement | null {
	return parts.contents.find((content) => content.panel === panel)?.element ?? null;
}
