import type {
	BrnHoverVia,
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
			return track({ ...state, mode: { ...mode, exit: 'tracked' } }, event);
		}
		case 'hovering': {
			switch (mode.phase) {
				case 'impatient':
				case 'held':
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

function untrackedMode(mode: BrnPopoverMode): BrnPopoverMode {
	switch (mode.kind) {
		case 'pinned': {
			return { ...mode, exit: 'untracked' };
		}
		case 'hovering': {
			return mode.phase === 'crossing' ? { kind: 'hovering', phase: mode.patience } : mode;
		}
	}
}

export function brnUntracked(state: OpenState): OpenState {
	return modeTracked(state.mode) ? { ...state, mode: untrackedMode(state.mode) } : state;
}

export function brnUntrackedByPointer(state: OpenState, via: BrnHoverVia): OpenState {
	switch (via) {
		case 'hover': {
			return brnUntracked(state);
		}
		case 'focus': {
			return state;
		}
	}
}

function modeTracked(mode: BrnPopoverMode): boolean {
	switch (mode.kind) {
		case 'pinned': {
			return mode.exit === 'tracked';
		}
		case 'hovering': {
			return mode.phase === 'crossing';
		}
	}
}

function tracked(state: BrnPopoverState): boolean {
	return state.kind === 'open' && modeTracked(state.mode);
}

export function brnCrossingSettled<M extends Move>(before: BrnPopoverState, move: M): M {
	if (!tracked(before) || tracked(move.state)) return move;
	return { ...move, commands: [...move.commands, STOP_TRACKING] };
}
