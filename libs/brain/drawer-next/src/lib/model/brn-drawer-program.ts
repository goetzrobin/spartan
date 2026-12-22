import { brnDrawerDecided, type BrnDrawerSnapAnswer } from './brn-drawer-decision';
import type {
	BrnDrawerCommand,
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerSnapChange,
	BrnDrawerState,
	BrnDrawerStep,
} from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

export type BrnDrawerProgramState =
	| { readonly kind: 'settled'; readonly drawer: BrnDrawerState; readonly asks: number }
	| {
			readonly kind: 'asking';
			readonly drawer: BrnDrawerState;
			readonly asks: number;
			readonly held: BrnDrawerStep;
			readonly answer: BrnDrawerSnapAnswer;
			readonly waiting: readonly BrnDrawerEvent[];
	  };

export type BrnDrawerProgramEvent =
	| BrnDrawerEvent
	| { readonly type: 'snap-change-cancelled'; readonly ask: number }
	| { readonly type: 'snap-change-answered'; readonly ask: number };

export type BrnDrawerProgramOutsideEvent = never;

export type BrnDrawerSnapAsk = {
	readonly type: 'ask-snap-point-change';
	readonly ask: number;
	readonly change: BrnDrawerSnapChange;
};

export type BrnDrawerProgramCommand = BrnDrawerCommand | BrnDrawerSnapAsk;

export interface BrnDrawerProgramStep {
	readonly state: BrnDrawerProgramState;
	readonly commands: readonly BrnDrawerProgramCommand[];
}

type Asking = Extract<BrnDrawerProgramState, { readonly kind: 'asking' }>;
type SnapChange = Extract<BrnDrawerCommand, { readonly type: 'emit-snap-point-change' }>;

export function brnInitialDrawerProgramState(drawer: BrnDrawerState): BrnDrawerProgramState {
	return { kind: 'settled', drawer, asks: 0 };
}

function unchanged(state: BrnDrawerProgramState): BrnDrawerProgramStep {
	return { state, commands: [] };
}

function asked(step: BrnDrawerStep): SnapChange | null {
	return step.commands.find((command): command is SnapChange => command.type === 'emit-snap-point-change') ?? null;
}

function advance(
	drawer: BrnDrawerState,
	asks: number,
	events: readonly BrnDrawerEvent[],
	context: BrnDrawerContext,
): BrnDrawerProgramStep {
	const [event, ...later] = events;
	if (event === undefined) {
		return { state: { kind: 'settled', drawer, asks }, commands: [] };
	}
	const step = nextBrnDrawerState(drawer, event, context);
	const change = asked(step);
	if (change !== null) {
		const ask = asks + 1;
		return {
			state: { kind: 'asking', drawer, asks: ask, held: step, answer: 'allowed', waiting: later },
			commands: [{ type: 'ask-snap-point-change', ask, change: change.change }],
		};
	}
	const next = advance(step.state, asks, later, context);
	return { state: next.state, commands: [...step.commands, ...next.commands] };
}

function answered(state: Asking, context: BrnDrawerContext): BrnDrawerProgramStep {
	const decided = brnDrawerDecided(state.drawer, state.held, state.answer);
	const next = advance(decided.state, state.asks, state.waiting, context);
	return { state: next.state, commands: [...decided.commands, ...next.commands] };
}

function deferred(state: Asking, event: BrnDrawerEvent): BrnDrawerProgramStep {
	return unchanged({ ...state, waiting: [...state.waiting, event] });
}

function settled(
	state: Extract<BrnDrawerProgramState, { readonly kind: 'settled' }>,
	event: BrnDrawerProgramEvent,
	context: BrnDrawerContext,
): BrnDrawerProgramStep {
	switch (event.type) {
		case 'snap-change-cancelled':
		case 'snap-change-answered': {
			return unchanged(state);
		}
		case 'measured':
		case 'popup-unmounted':
		case 'snap-point-input':
		case 'snap-points-input':
		case 'snap-point-requested':
		case 'swipe-pressed':
		case 'swipe-moved':
		case 'swipe-moved-unpressed':
		case 'swipe-released':
		case 'swipe-pointer-cancelled':
		case 'swipe-cancelled':
		case 'swipe-moved-other-button':
		case 'swipe-close-answered':
		case 'open-input-frame-ended':
		case 'closed':
		case 'opened':
		case 'hidden':
		case 'nested-drawer-present':
		case 'nested-drawer-absent':
		case 'destroyed': {
			return advance(state.drawer, state.asks, [event], context);
		}
	}
}

function asking(state: Asking, event: BrnDrawerProgramEvent, context: BrnDrawerContext): BrnDrawerProgramStep {
	switch (event.type) {
		case 'snap-change-cancelled': {
			return event.ask === state.asks ? unchanged({ ...state, answer: 'cancelled' }) : unchanged(state);
		}
		case 'snap-change-answered': {
			return event.ask === state.asks ? answered(state, context) : unchanged(state);
		}
		case 'measured':
		case 'popup-unmounted':
		case 'snap-point-input':
		case 'snap-points-input':
		case 'snap-point-requested':
		case 'swipe-pressed':
		case 'swipe-moved':
		case 'swipe-moved-unpressed':
		case 'swipe-released':
		case 'swipe-pointer-cancelled':
		case 'swipe-cancelled':
		case 'swipe-moved-other-button':
		case 'swipe-close-answered':
		case 'open-input-frame-ended':
		case 'closed':
		case 'opened':
		case 'hidden':
		case 'nested-drawer-present':
		case 'nested-drawer-absent':
		case 'destroyed': {
			return deferred(state, event);
		}
	}
}

export function nextBrnDrawerProgramState(
	state: BrnDrawerProgramState,
	event: BrnDrawerProgramEvent,
	context: BrnDrawerContext,
): BrnDrawerProgramStep {
	switch (state.kind) {
		case 'settled': {
			return settled(state, event, context);
		}
		case 'asking': {
			return asking(state, event, context);
		}
	}
}
