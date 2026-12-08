import type { BrnTransitionPhase } from '@spartan-ng/brain/core';

export type BrnNavigationMenuPanelPhase = BrnTransitionPhase | 'returning' | 'shown';

export type BrnNavigationMenuEntering<P> =
	| { readonly kind: 'unrendered' }
	| { readonly kind: 'mounted-open'; readonly panel: P }
	| { readonly kind: 'settled' }
	| { readonly kind: 'starting'; readonly panel: P; readonly change: number }
	| { readonly kind: 'returning'; readonly panel: P; readonly change: number };

export interface BrnNavigationMenuLeaving<P> {
	readonly panel: P;
	readonly change: number;
}

export interface BrnNavigationMenuPanelsState<P> {
	readonly changes: number;
	readonly entering: BrnNavigationMenuEntering<P>;
	readonly leaving: readonly BrnNavigationMenuLeaving<P>[];
}

export type BrnNavigationMenuPanelsEvent<P> =
	| { readonly type: 'menu-rendered' }
	| { readonly type: 'shown-changed'; readonly from: P | null; readonly to: P | null }
	| { readonly type: 'first-frame-painted'; readonly change: number }
	| { readonly type: 'leave-finished'; readonly change: number }
	| { readonly type: 'leave-interrupted'; readonly change: number }
	| { readonly type: 'viewport-detached' };

export type BrnNavigationMenuPanelsCommand<P> =
	| { readonly type: 'await-render' }
	| { readonly type: 'await-first-frame'; readonly change: number }
	| { readonly type: 'await-leave'; readonly panel: P; readonly change: number }
	| { readonly type: 'await-leave-animations'; readonly panel: P; readonly change: number };

export interface BrnNavigationMenuPanelsStep<P> {
	readonly state: BrnNavigationMenuPanelsState<P>;
	readonly commands: readonly BrnNavigationMenuPanelsCommand<P>[];
	readonly removed: readonly P[];
}

export function initialBrnNavigationMenuPanels<P>(): BrnNavigationMenuPanelsState<P> {
	return { changes: 0, entering: { kind: 'unrendered' }, leaving: [] };
}

export function startBrnNavigationMenuPanels<P>(): BrnNavigationMenuPanelsStep<P> {
	return { state: initialBrnNavigationMenuPanels(), commands: [{ type: 'await-render' }], removed: [] };
}

function stay<P>(state: BrnNavigationMenuPanelsState<P>): BrnNavigationMenuPanelsStep<P> {
	return { state, commands: [], removed: [] };
}

function isLeaving<P>(state: BrnNavigationMenuPanelsState<P>, panel: P): boolean {
	return state.leaving.some((entry) => entry.panel === panel);
}

function leavingPanels<P>(leaving: readonly BrnNavigationMenuLeaving<P>[]): readonly P[] {
	return leaving.map((entry) => entry.panel);
}

function shownBeforeRender<P>(
	state: BrnNavigationMenuPanelsState<P>,
	from: P | null,
	to: P | null,
): BrnNavigationMenuPanelsStep<P> {
	if (from === to) return stay(state);
	const entering: BrnNavigationMenuEntering<P> =
		to === null ? { kind: 'unrendered' } : { kind: 'mounted-open', panel: to };
	return { state: { ...state, changes: state.changes + 1, entering }, commands: [], removed: [] };
}

function enteringOf<P>(
	state: BrnNavigationMenuPanelsState<P>,
	to: P | null,
	change: number,
): BrnNavigationMenuEntering<P> {
	if (to === null) return { kind: 'settled' };
	return isLeaving(state, to) ? { kind: 'returning', panel: to, change } : { kind: 'starting', panel: to, change };
}

function shownAfterRender<P>(
	state: BrnNavigationMenuPanelsState<P>,
	from: P | null,
	to: P | null,
): BrnNavigationMenuPanelsStep<P> {
	if (from === to) return stay(state);
	const change = state.changes + 1;
	const staying = state.leaving.filter((entry) => entry.panel !== to && entry.panel !== from);
	const leaving = from === null ? staying : [...staying, { panel: from, change }];
	const enterCommands: BrnNavigationMenuPanelsCommand<P>[] = to === null ? [] : [{ type: 'await-first-frame', change }];
	const leaveCommands: BrnNavigationMenuPanelsCommand<P>[] =
		from === null ? [] : [{ type: 'await-leave', panel: from, change }];
	return {
		state: { changes: change, entering: enteringOf(state, to, change), leaving },
		commands: [...enterCommands, ...leaveCommands],
		removed: [],
	};
}

function leaveFinished<P>(state: BrnNavigationMenuPanelsState<P>, change: number): BrnNavigationMenuPanelsStep<P> {
	const finished = state.leaving.filter((entry) => entry.change === change);
	if (finished.length === 0) return stay(state);
	return {
		state: { ...state, leaving: state.leaving.filter((entry) => entry.change !== change) },
		commands: [],
		removed: leavingPanels(finished),
	};
}

function leaveInterrupted<P>(state: BrnNavigationMenuPanelsState<P>, change: number): BrnNavigationMenuPanelsStep<P> {
	const interrupted = state.leaving.filter((entry) => entry.change === change);
	return {
		state,
		commands: interrupted.map((entry) => ({ type: 'await-leave-animations', panel: entry.panel, change })),
		removed: [],
	};
}

function detached<P>(
	state: BrnNavigationMenuPanelsState<P>,
	entering: BrnNavigationMenuEntering<P>,
): BrnNavigationMenuPanelsStep<P> {
	return {
		state: { changes: state.changes, entering, leaving: [] },
		commands: [],
		removed: leavingPanels(state.leaving),
	};
}

function beforeRender<P>(
	state: BrnNavigationMenuPanelsState<P>,
	event: BrnNavigationMenuPanelsEvent<P>,
): BrnNavigationMenuPanelsStep<P> {
	switch (event.type) {
		case 'menu-rendered': {
			return stay({ ...state, entering: { kind: 'settled' } });
		}
		case 'shown-changed': {
			return shownBeforeRender(state, event.from, event.to);
		}
		case 'first-frame-painted': {
			return stay(state);
		}
		case 'leave-finished': {
			return leaveFinished(state, event.change);
		}
		case 'leave-interrupted': {
			return leaveInterrupted(state, event.change);
		}
		case 'viewport-detached': {
			return detached(state, { kind: 'unrendered' });
		}
	}
}

function firstFramePainted<P>(
	state: BrnNavigationMenuPanelsState<P>,
	entering: Exclude<BrnNavigationMenuEntering<P>, { kind: 'unrendered' | 'mounted-open' }>,
	change: number,
): BrnNavigationMenuPanelsStep<P> {
	switch (entering.kind) {
		case 'settled': {
			return stay(state);
		}
		case 'starting':
		case 'returning': {
			return entering.change === change ? stay({ ...state, entering: { kind: 'settled' } }) : stay(state);
		}
	}
}

function afterRender<P>(
	state: BrnNavigationMenuPanelsState<P>,
	entering: Exclude<BrnNavigationMenuEntering<P>, { kind: 'unrendered' | 'mounted-open' }>,
	event: BrnNavigationMenuPanelsEvent<P>,
): BrnNavigationMenuPanelsStep<P> {
	switch (event.type) {
		case 'menu-rendered': {
			return stay(state);
		}
		case 'shown-changed': {
			return shownAfterRender(state, event.from, event.to);
		}
		case 'first-frame-painted': {
			return firstFramePainted(state, entering, event.change);
		}
		case 'leave-finished': {
			return leaveFinished(state, event.change);
		}
		case 'leave-interrupted': {
			return leaveInterrupted(state, event.change);
		}
		case 'viewport-detached': {
			return detached(state, { kind: 'settled' });
		}
	}
}

export function nextBrnNavigationMenuPanels<P>(
	state: BrnNavigationMenuPanelsState<P>,
	event: BrnNavigationMenuPanelsEvent<P>,
): BrnNavigationMenuPanelsStep<P> {
	const entering = state.entering;
	switch (entering.kind) {
		case 'unrendered':
		case 'mounted-open': {
			return beforeRender(state, event);
		}
		case 'settled':
		case 'starting':
		case 'returning': {
			return afterRender(state, entering, event);
		}
	}
}

export function brnNavigationMenuPanelPhase<P>(
	state: BrnNavigationMenuPanelsState<P>,
	panel: P,
): BrnNavigationMenuPanelPhase {
	if (isLeaving(state, panel)) return 'ending';
	switch (state.entering.kind) {
		case 'unrendered':
		case 'mounted-open':
		case 'settled': {
			return 'shown';
		}
		case 'starting':
		case 'returning': {
			return state.entering.panel === panel ? state.entering.kind : 'shown';
		}
	}
}

export function brnNavigationMenuLeavingPanels<P>(state: BrnNavigationMenuPanelsState<P>): readonly P[] {
	return leavingPanels(state.leaving);
}
