import type {
	BrnPopoverCommand,
	BrnPopoverEvent,
	BrnPopoverMode,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type CrossEvent = Extract<BrnPopoverEvent, { type: 'hover-cross' }>;
type Move = Pick<BrnPopoverStep, 'state' | 'commands'>;

const STOP_TRACKING: BrnPopoverCommand = { type: 'stop-hover-exit-tracking' };

function track(state: OpenState, event: CrossEvent): BrnPopoverStep {
	return {
		state,
		commands: [{ type: 'track-hover-exit', closeDelay: event.closeDelay, from: event.from }],
		request: null,
	};
}

export function brnCrossWhileOpen(state: OpenState, event: CrossEvent): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'pinned': {
			return track(state, event);
		}
		case 'hovering': {
			switch (mode.phase) {
				case 'impatient':
				case 'patient': {
					return track({ ...state, mode: { kind: 'hovering', phase: 'crossing', patience: mode.phase } }, event);
				}
				case 'crossing': {
					return track(state, event);
				}
				case 'leaving': {
					return unchanged(state);
				}
			}
		}
	}
}

function crossing(state: BrnPopoverState): boolean {
	return state.kind === 'open' && modeCrossing(state.mode);
}

function modeCrossing(mode: BrnPopoverMode): boolean {
	return mode.kind === 'hovering' && mode.phase === 'crossing';
}

export function brnCrossingSettled<M extends Move>(before: BrnPopoverState, move: M): M {
	if (!crossing(before) || crossing(move.state)) return move;
	return { ...move, commands: [...move.commands, STOP_TRACKING] };
}
