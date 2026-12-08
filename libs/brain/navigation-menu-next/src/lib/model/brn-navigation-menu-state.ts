import {
	type BrnNavigationMenuInstantCommand,
	type BrnNavigationMenuInstantEvent,
	type BrnNavigationMenuInstantState,
	initialBrnNavigationMenuInstant,
	nextBrnNavigationMenuInstant,
} from './brn-navigation-menu-instant';
import {
	type BrnNavigationMenuPanelView,
	type BrnNavigationMenuPanelsCommand,
	type BrnNavigationMenuPanelsEvent,
	type BrnNavigationMenuPanelsState,
	initialBrnNavigationMenuPanels,
	nextBrnNavigationMenuPanels,
	brnNavigationMenuPanelView as panelView,
} from './brn-navigation-menu-panels';
import {
	type BrnNavigationMenuSizeState,
	initialBrnNavigationMenuSize,
	nextBrnNavigationMenuSize,
} from './brn-navigation-menu-size';
import {
	type BrnNavigationMenuValueCommand,
	type BrnNavigationMenuValueContext,
	type BrnNavigationMenuValueEvent,
	type BrnNavigationMenuValueState,
	initialBrnNavigationMenuValue,
	nextBrnNavigationMenuValue,
} from './brn-navigation-menu-value';

export type { BrnNavigationMenuPanelView } from './brn-navigation-menu-panels';

export interface BrnNavigationMenuState<P> {
	readonly value: BrnNavigationMenuValueState;
	readonly size: BrnNavigationMenuSizeState;
	readonly panels: BrnNavigationMenuPanelsState<P>;
	readonly instant: BrnNavigationMenuInstantState;
}

export type BrnNavigationMenuEvent<P> =
	| BrnNavigationMenuValueEvent
	| { readonly type: 'viewport-measured'; readonly width: number; readonly height: number }
	| { readonly type: 'viewport-detached' }
	| { readonly type: 'shown-changed'; readonly from: P | null; readonly to: P | null }
	| { readonly type: 'first-frame-painted'; readonly change: number }
	| { readonly type: 'leave-finished'; readonly change: number }
	| { readonly type: 'focus-entered'; readonly panel: P }
	| { readonly type: 'focus-left'; readonly panel: P }
	| { readonly type: 'popup-mounted' }
	| { readonly type: 'window-resized' }
	| { readonly type: 'frame-painted'; readonly step: number }
	| { readonly type: 'resize-settled'; readonly step: number };

export type BrnNavigationMenuCommand<P> =
	BrnNavigationMenuValueCommand | BrnNavigationMenuPanelsCommand<P> | BrnNavigationMenuInstantCommand;

export type BrnNavigationMenuContext = BrnNavigationMenuValueContext;

export interface BrnNavigationMenuStep<P> {
	readonly state: BrnNavigationMenuState<P>;
	readonly commands: readonly BrnNavigationMenuCommand<P>[];
}

export function startBrnNavigationMenu<P>(): BrnNavigationMenuStep<P> {
	return {
		state: {
			value: initialBrnNavigationMenuValue(),
			size: initialBrnNavigationMenuSize(),
			panels: initialBrnNavigationMenuPanels(),
			instant: initialBrnNavigationMenuInstant(),
		},
		commands: [],
	};
}

function panels<P>(state: BrnNavigationMenuState<P>, event: BrnNavigationMenuPanelsEvent<P>): BrnNavigationMenuStep<P> {
	const step = nextBrnNavigationMenuPanels(state.panels, event);
	return { state: { ...state, panels: step.state }, commands: step.commands };
}

function instant<P>(state: BrnNavigationMenuState<P>, event: BrnNavigationMenuInstantEvent): BrnNavigationMenuStep<P> {
	const step = nextBrnNavigationMenuInstant(state.instant, event);
	return { state: { ...state, instant: step.state }, commands: step.commands };
}

function shownChanged<P>(state: BrnNavigationMenuState<P>, from: P | null, to: P | null): BrnNavigationMenuStep<P> {
	const afterInstant = instant(state, { type: 'shown-changed', to });
	const afterPanels = panels(afterInstant.state, { type: 'shown-changed', from, to });
	return { state: afterPanels.state, commands: [...afterInstant.commands, ...afterPanels.commands] };
}

function viewportDetached<P>(state: BrnNavigationMenuState<P>): BrnNavigationMenuStep<P> {
	const sized = { ...state, size: nextBrnNavigationMenuSize(state.size, { type: 'viewport-detached' }) };
	return panels(sized, { type: 'viewport-detached' });
}

export function nextBrnNavigationMenu<P>(
	state: BrnNavigationMenuState<P>,
	event: BrnNavigationMenuEvent<P>,
	context: BrnNavigationMenuContext,
): BrnNavigationMenuStep<P> {
	switch (event.type) {
		case 'items-ready':
		case 'value-input':
		case 'shown':
		case 'show-settled':
		case 'show-unmatched': {
			const step = nextBrnNavigationMenuValue(state.value, event, context);
			return { state: { ...state, value: step.state }, commands: step.commands };
		}
		case 'viewport-measured': {
			return { state: { ...state, size: nextBrnNavigationMenuSize(state.size, event) }, commands: [] };
		}
		case 'viewport-detached': {
			return viewportDetached(state);
		}
		case 'shown-changed': {
			return shownChanged(state, event.from, event.to);
		}
		case 'first-frame-painted':
		case 'leave-finished':
		case 'focus-entered':
		case 'focus-left': {
			return panels(state, event);
		}
		case 'popup-mounted':
		case 'window-resized':
		case 'frame-painted':
		case 'resize-settled': {
			return instant(state, event);
		}
	}
}

export function brnNavigationMenuPanelView<P>(state: BrnNavigationMenuState<P>, panel: P): BrnNavigationMenuPanelView {
	return panelView(state.panels, panel);
}
