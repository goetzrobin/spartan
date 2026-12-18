import { brnDrawerDecided, type BrnDrawerSnapAnswer } from './brn-drawer-decision';
import type {
	BrnDrawerChangeReason,
	BrnDrawerCommand,
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerState,
	BrnDrawerStep,
} from './brn-drawer-model';
import type { BrnDrawerSnapPoint } from './brn-drawer-snap-points';
import { nextBrnDrawerState } from './brn-drawer-steps';

export type BrnDrawerProgramState =
	| { readonly kind: 'settled'; readonly drawer: BrnDrawerState; readonly asks: number }
	| {
			readonly kind: 'asking';
			readonly drawer: BrnDrawerState;
			readonly asks: number;
			readonly held: BrnDrawerStep;
			readonly answer: BrnDrawerSnapAnswer;
	  };

export type BrnDrawerProgramEvent =
	| BrnDrawerEvent
	| { readonly type: 'snap-change-cancelled'; readonly ask: number }
	| { readonly type: 'snap-change-answered'; readonly ask: number };

export type BrnDrawerProgramOutsideEvent = never;

export type BrnDrawerSnapAsk = {
	readonly type: 'ask-snap-point-change';
	readonly ask: number;
	readonly value: BrnDrawerSnapPoint | null;
	readonly reason: BrnDrawerChangeReason;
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
	event: BrnDrawerEvent,
	context: BrnDrawerContext,
): BrnDrawerProgramStep {
	const step = nextBrnDrawerState(drawer, event, context);
	const change = asked(step);
	if (change === null) {
		return { state: { kind: 'settled', drawer: step.state, asks }, commands: step.commands };
	}
	const ask = asks + 1;
	return {
		state: { kind: 'asking', drawer, asks: ask, held: step, answer: 'allowed' },
		commands: [{ type: 'ask-snap-point-change', ask, value: change.value, reason: change.reason }],
	};
}

function committed(state: Asking): BrnDrawerStep {
	return brnDrawerDecided(state.drawer, state.held, state.answer);
}

function answered(state: Asking): BrnDrawerProgramStep {
	const decided = committed(state);
	return { state: { kind: 'settled', drawer: decided.state, asks: state.asks }, commands: decided.commands };
}

function overtaken(state: Asking, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerProgramStep {
	const decided = committed(state);
	const next = advance(decided.state, state.asks, event, context);
	return { state: next.state, commands: [...decided.commands, ...next.commands] };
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
		case 'snap-point-input':
		case 'snap-points-input':
		case 'snap-point-requested':
		case 'swipe-pressed':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-close-answered':
		case 'closed':
		case 'opened':
		case 'hidden':
		case 'destroyed': {
			return advance(state.drawer, state.asks, event, context);
		}
	}
}

function asking(state: Asking, event: BrnDrawerProgramEvent, context: BrnDrawerContext): BrnDrawerProgramStep {
	switch (event.type) {
		case 'snap-change-cancelled': {
			return event.ask === state.asks ? unchanged({ ...state, answer: 'cancelled' }) : unchanged(state);
		}
		case 'snap-change-answered': {
			return event.ask === state.asks ? answered(state) : unchanged(state);
		}
		case 'measured':
		case 'snap-point-input':
		case 'snap-points-input':
		case 'snap-point-requested':
		case 'swipe-pressed':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-close-answered':
		case 'closed':
		case 'opened':
		case 'hidden':
		case 'destroyed': {
			return overtaken(state, event, context);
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
