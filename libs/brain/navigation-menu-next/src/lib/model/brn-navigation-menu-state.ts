import {
	type BrnNavigationMenuFocusState,
	brnNavigationMenuFocusInside,
	initialBrnNavigationMenuFocus,
	nextBrnNavigationMenuFocus,
} from './brn-navigation-menu-focus';
import {
	type BrnNavigationMenuInstantCommand,
	type BrnNavigationMenuInstantEvent,
	type BrnNavigationMenuInstantState,
	initialBrnNavigationMenuInstant,
	nextBrnNavigationMenuInstant,
} from './brn-navigation-menu-instant';
import {
	type BrnNavigationMenuPanelsCommand,
	type BrnNavigationMenuPanelsEvent,
	type BrnNavigationMenuPanelsState,
	type BrnNavigationMenuPanelsStep,
	brnNavigationMenuPanelPhase,
	nextBrnNavigationMenuPanels,
	startBrnNavigationMenuPanels,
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

export interface BrnNavigationMenuState<P> {
	readonly value: BrnNavigationMenuValueState;
	readonly shown: P | null;
	readonly size: BrnNavigationMenuSizeState;
	readonly panels: BrnNavigationMenuPanelsState<P>;
	readonly focus: BrnNavigationMenuFocusState<P>;
	readonly instant: BrnNavigationMenuInstantState;
}

export type BrnNavigationMenuEvent<P> =
	| BrnNavigationMenuValueEvent
	| { readonly type: 'viewport-measured'; readonly width: number; readonly height: number }
	| { readonly type: 'viewport-detached' }
	| { readonly type: 'menu-rendered' }
	| { readonly type: 'shown-changed'; readonly to: P | null }
	| { readonly type: 'first-frame-painted'; readonly change: number }
	| { readonly type: 'leave-finished'; readonly change: number }
	| { readonly type: 'leave-interrupted'; readonly change: number }
	| { readonly type: 'focus-entered'; readonly panel: P }
	| { readonly type: 'focus-left'; readonly panel: P }
	| { readonly type: 'popup-mounted'; readonly open: boolean }
	| { readonly type: 'window-resized' }
	| { readonly type: 'mount-settled'; readonly step: number }
	| { readonly type: 'resize-settled'; readonly step: number };

export type BrnNavigationMenuOutsideEvent = never;

export type BrnNavigationMenuCommand<P> =
	BrnNavigationMenuValueCommand | BrnNavigationMenuPanelsCommand<P> | BrnNavigationMenuInstantCommand;

export type BrnNavigationMenuContext = BrnNavigationMenuValueContext;

export interface BrnNavigationMenuStep<P> {
	readonly state: BrnNavigationMenuState<P>;
	readonly commands: readonly BrnNavigationMenuCommand<P>[];
}

export interface BrnNavigationMenuPanelView {
	readonly startingStyle: boolean;
	readonly endingStyle: boolean;
	readonly outOfFlow: boolean;
	readonly inert: boolean;
}

export function startBrnNavigationMenu<P>(): BrnNavigationMenuStep<P> {
	const panels = startBrnNavigationMenuPanels<P>();
	return {
		state: {
			value: initialBrnNavigationMenuValue(),
			shown: null,
			size: initialBrnNavigationMenuSize(),
			panels: panels.state,
			focus: initialBrnNavigationMenuFocus(),
			instant: initialBrnNavigationMenuInstant(),
		},
		commands: panels.commands,
	};
}

function withPanels<P>(
	state: BrnNavigationMenuState<P>,
	step: BrnNavigationMenuPanelsStep<P>,
): BrnNavigationMenuStep<P> {
	const focus = step.removed.reduce(
		(current, panel) => nextBrnNavigationMenuFocus(current, { type: 'panel-removed', panel }),
		state.focus,
	);
	return { state: { ...state, panels: step.state, focus }, commands: step.commands };
}

function panels<P>(state: BrnNavigationMenuState<P>, event: BrnNavigationMenuPanelsEvent<P>): BrnNavigationMenuStep<P> {
	return withPanels(state, nextBrnNavigationMenuPanels(state.panels, event));
}

function instant<P>(state: BrnNavigationMenuState<P>, event: BrnNavigationMenuInstantEvent): BrnNavigationMenuStep<P> {
	const step = nextBrnNavigationMenuInstant(state.instant, event);
	return { state: { ...state, instant: step.state }, commands: step.commands };
}

function openingOf<P>(from: P | null, to: P | null): BrnNavigationMenuInstantEvent | null {
	if (from === null && to !== null) return { type: 'opened' };
	if (from !== null && to === null) return { type: 'closed' };
	return null;
}

function shownChanged<P>(state: BrnNavigationMenuState<P>, to: P | null): BrnNavigationMenuStep<P> {
	const from = state.shown;
	if (from === to) return { state, commands: [] };
	const opening = openingOf(from, to);
	const shown = { ...state, shown: to };
	const afterInstant = opening === null ? { state: shown, commands: [] } : instant(shown, opening);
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
			return shownChanged(state, event.to);
		}
		case 'menu-rendered':
		case 'first-frame-painted':
		case 'leave-finished':
		case 'leave-interrupted': {
			return panels(state, event);
		}
		case 'focus-entered':
		case 'focus-left': {
			return { state: { ...state, focus: nextBrnNavigationMenuFocus(state.focus, event) }, commands: [] };
		}
		case 'popup-mounted':
		case 'window-resized':
		case 'mount-settled':
		case 'resize-settled': {
			return instant(state, event);
		}
	}
}

export function brnNavigationMenuPanelView<P>(
	state: BrnNavigationMenuState<P>,
	panel: P,
	active: P | null,
): BrnNavigationMenuPanelView {
	const phase = brnNavigationMenuPanelPhase(state.panels, panel);
	const leaving = phase === 'ending';
	const unannounced = active === panel && state.shown !== panel;
	return {
		startingStyle: phase === 'starting' || (phase === 'shown' && unannounced),
		endingStyle: leaving || phase === 'returning',
		outOfFlow: leaving,
		inert: leaving && !brnNavigationMenuFocusInside(state.focus, panel),
	};
}
