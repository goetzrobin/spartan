export type BrnNavigationMenuPanelPhase = 'starting' | 'returning' | 'shown' | 'ending';

export type BrnNavigationMenuEntering<P> =
	| { readonly kind: 'settled' }
	| { readonly kind: 'starting'; readonly panel: P; readonly change: number }
	| { readonly kind: 'returning'; readonly panel: P; readonly change: number };

export type BrnNavigationMenuFocus<P> = { readonly kind: 'outside' } | { readonly kind: 'inside'; readonly panel: P };

export interface BrnNavigationMenuPanelView {
	readonly startingStyle: boolean;
	readonly endingStyle: boolean;
	readonly outOfFlow: boolean;
	readonly inert: boolean;
}

export interface BrnNavigationMenuLeaving<P> {
	readonly panel: P;
	readonly change: number;
}

export interface BrnNavigationMenuPanelsState<P> {
	readonly changes: number;
	readonly entering: BrnNavigationMenuEntering<P>;
	readonly leaving: readonly BrnNavigationMenuLeaving<P>[];
	readonly focus: BrnNavigationMenuFocus<P>;
}

export type BrnNavigationMenuPanelsEvent<P> =
	| { readonly type: 'shown-changed'; readonly from: P | null; readonly to: P | null }
	| { readonly type: 'first-frame-painted'; readonly change: number }
	| { readonly type: 'leave-finished'; readonly change: number }
	| { readonly type: 'viewport-detached' }
	| { readonly type: 'focus-entered'; readonly panel: P }
	| { readonly type: 'focus-left'; readonly panel: P };

export type BrnNavigationMenuPanelsCommand<P> =
	| { readonly type: 'await-first-frame'; readonly change: number }
	| { readonly type: 'await-leave'; readonly panel: P; readonly change: number };

export interface BrnNavigationMenuPanelsStep<P> {
	readonly state: BrnNavigationMenuPanelsState<P>;
	readonly commands: readonly BrnNavigationMenuPanelsCommand<P>[];
}

export function initialBrnNavigationMenuPanels<P>(): BrnNavigationMenuPanelsState<P> {
	return { changes: 0, entering: { kind: 'settled' }, leaving: [], focus: { kind: 'outside' } };
}

function isLeaving<P>(state: BrnNavigationMenuPanelsState<P>, panel: P): boolean {
	return state.leaving.some((entry) => entry.panel === panel);
}

function enteringOf<P>(
	state: BrnNavigationMenuPanelsState<P>,
	to: P | null,
	change: number,
): BrnNavigationMenuEntering<P> {
	if (to === null) return { kind: 'settled' };
	return isLeaving(state, to) ? { kind: 'returning', panel: to, change } : { kind: 'starting', panel: to, change };
}

function shownChanged<P>(
	state: BrnNavigationMenuPanelsState<P>,
	from: P | null,
	to: P | null,
): BrnNavigationMenuPanelsStep<P> {
	if (from === to) return { state, commands: [] };
	const change = state.changes + 1;
	const staying = state.leaving.filter((entry) => entry.panel !== to && entry.panel !== from);
	const leaving = from === null ? staying : [...staying, { panel: from, change }];
	const enterCommands: BrnNavigationMenuPanelsCommand<P>[] = to === null ? [] : [{ type: 'await-first-frame', change }];
	const leaveCommands: BrnNavigationMenuPanelsCommand<P>[] =
		from === null ? [] : [{ type: 'await-leave', panel: from, change }];
	return {
		state: { ...state, changes: change, entering: enteringOf(state, to, change), leaving },
		commands: [...enterCommands, ...leaveCommands],
	};
}

function firstFramePainted<P>(state: BrnNavigationMenuPanelsState<P>, change: number): BrnNavigationMenuPanelsState<P> {
	switch (state.entering.kind) {
		case 'settled': {
			return state;
		}
		case 'starting':
		case 'returning': {
			return state.entering.change === change ? { ...state, entering: { kind: 'settled' } } : state;
		}
	}
}

function focusLeft<P>(state: BrnNavigationMenuPanelsState<P>, panel: P): BrnNavigationMenuPanelsState<P> {
	switch (state.focus.kind) {
		case 'outside': {
			return state;
		}
		case 'inside': {
			return state.focus.panel === panel ? { ...state, focus: { kind: 'outside' } } : state;
		}
	}
}

function leaveFinished<P>(state: BrnNavigationMenuPanelsState<P>, change: number): BrnNavigationMenuPanelsState<P> {
	const leaving = state.leaving.filter((entry) => entry.change !== change);
	return leaving.length === state.leaving.length ? state : { ...state, leaving };
}

export function nextBrnNavigationMenuPanels<P>(
	state: BrnNavigationMenuPanelsState<P>,
	event: BrnNavigationMenuPanelsEvent<P>,
): BrnNavigationMenuPanelsStep<P> {
	switch (event.type) {
		case 'shown-changed': {
			return shownChanged(state, event.from, event.to);
		}
		case 'first-frame-painted': {
			return { state: firstFramePainted(state, event.change), commands: [] };
		}
		case 'leave-finished': {
			return { state: leaveFinished(state, event.change), commands: [] };
		}
		case 'viewport-detached': {
			return { state: { ...initialBrnNavigationMenuPanels<P>(), changes: state.changes }, commands: [] };
		}
		case 'focus-entered': {
			return { state: { ...state, focus: { kind: 'inside', panel: event.panel } }, commands: [] };
		}
		case 'focus-left': {
			return { state: focusLeft(state, event.panel), commands: [] };
		}
	}
}

export function brnNavigationMenuPanelPhase<P>(
	state: BrnNavigationMenuPanelsState<P>,
	panel: P,
): BrnNavigationMenuPanelPhase {
	if (isLeaving(state, panel)) return 'ending';
	switch (state.entering.kind) {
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
	return state.leaving.map((entry) => entry.panel);
}

function hasFocus<P>(state: BrnNavigationMenuPanelsState<P>, panel: P): boolean {
	switch (state.focus.kind) {
		case 'outside': {
			return false;
		}
		case 'inside': {
			return state.focus.panel === panel;
		}
	}
}

export function brnNavigationMenuPanelView<P>(
	state: BrnNavigationMenuPanelsState<P>,
	panel: P,
): BrnNavigationMenuPanelView {
	const phase = brnNavigationMenuPanelPhase(state, panel);
	const leaving = phase === 'ending';
	return {
		startingStyle: phase === 'starting',
		endingStyle: leaving || phase === 'returning',
		outOfFlow: leaving,
		inert: leaving && !hasFocus(state, panel),
	};
}
