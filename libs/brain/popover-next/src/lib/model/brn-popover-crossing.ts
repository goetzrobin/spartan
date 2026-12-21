import type { BrnCrossingMode } from './brn-popover-aim';
import { BRN_AIM_INTENT_MS, brnAimLatest, brnAimOnPath, brnAimReversed, brnAimTooSlow } from './brn-popover-aim';
import { leaveHovering } from './brn-popover-hover';
import type {
	BrnHoverPatience,
	BrnHoverVia,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverMode,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type HoveringMode = Extract<BrnPopoverMode, { kind: 'hovering' }>;
type CrossEvent = Extract<BrnPopoverEvent, { type: 'hover-cross' }>;
type AimEvent = Extract<BrnPopoverEvent, { type: 'hover-aim' }>;
type Move = Pick<BrnPopoverStep, 'state' | 'commands'>;

const STOP_TRACKING: BrnPopoverCommand = { type: 'stop-hover-exit-tracking' };
const CANCEL_INTENT: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-intent' };
const START_INTENT: BrnPopoverCommand = {
	type: 'start-timer',
	timer: 'hover-intent',
	ms: BRN_AIM_INTENT_MS,
	trigger: null,
};

function track(state: OpenState, event: CrossEvent): BrnPopoverStep {
	return {
		state,
		commands: [{ type: 'track-hover-exit', closeDelay: event.closeDelay, from: event.from, exit: event.exit }],
		request: null,
	};
}

function crossingFrom(patience: BrnHoverPatience, event: CrossEvent): BrnCrossingMode {
	return {
		kind: 'hovering',
		phase: 'crossing',
		patience,
		aim: 'trough',
		last: { kind: 'unseen' },
		side: event.side,
		lastOnPath: event.exit,
		closeDelay: event.closeDelay,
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
					return track({ ...state, mode: crossingFrom(mode.phase, event) }, event);
				}
				case 'crossing': {
					const again = track({ ...state, mode: crossingFrom(mode.patience, event) }, event);
					return mode.aim === 'triangle' ? { ...again, commands: [CANCEL_INTENT, ...again.commands] } : again;
				}
				case 'interacted':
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
			return untrackedHovering(mode);
		}
	}
}

function untrackedHovering(mode: HoveringMode): BrnPopoverMode {
	switch (mode.phase) {
		case 'crossing': {
			return { kind: 'hovering', phase: mode.patience };
		}
		case 'leaving': {
			return mode.returnsTo === 'following' ? mode : { ...mode, exit: 'untracked' };
		}
		case 'impatient':
		case 'held':
		case 'patient':
		case 'interacted': {
			return mode;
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
			return hoveringTracked(mode);
		}
	}
}

function hoveringTracked(mode: HoveringMode): boolean {
	switch (mode.phase) {
		case 'crossing': {
			return true;
		}
		case 'leaving': {
			return mode.returnsTo !== 'following' && mode.exit === 'tracked';
		}
		case 'impatient':
		case 'held':
		case 'patient':
		case 'interacted': {
			return false;
		}
	}
}

function tracked(state: BrnPopoverState): boolean {
	return state.kind === 'open' && modeTracked(state.mode);
}

function aimsAtPopup(state: BrnPopoverState): boolean {
	return state.kind === 'open' && state.mode.kind === 'hovering' && state.mode.phase === 'crossing'
		? state.mode.aim === 'triangle'
		: false;
}

export function brnCrossingSettled<M extends Move>(before: BrnPopoverState, move: M): M {
	if (!tracked(before) || tracked(move.state)) return move;
	const intent = aimsAtPopup(before) ? [CANCEL_INTENT] : [];
	return { ...move, commands: [...move.commands, ...intent, STOP_TRACKING] };
}

function aimIntoTrough(state: OpenState, mode: BrnCrossingMode): BrnPopoverStep {
	switch (mode.aim) {
		case 'trough': {
			return unchanged(state);
		}
		case 'triangle': {
			return { state: { ...state, mode: { ...mode, aim: 'trough' } }, commands: [CANCEL_INTENT], request: null };
		}
	}
}

function aimWhileCrossing(state: OpenState, mode: BrnCrossingMode, event: AimEvent): BrnPopoverStep {
	const last = brnAimLatest(mode.last, event.sample);
	switch (event.zone) {
		case 'trough': {
			return aimIntoTrough(state, mode);
		}
		case 'triangle': {
			if (brnAimTooSlow(mode.last, event.sample)) return leaveHovering(state, mode, mode.closeDelay, 'trigger-hover');
			return { state: { ...state, mode: { ...mode, aim: event.zone, last } }, commands: [START_INTENT], request: null };
		}
	}
}

function reversibleAim(state: OpenState, mode: BrnCrossingMode, event: AimEvent): BrnPopoverStep {
	if (brnAimReversed(mode, event.sample)) return leaveHovering(state, mode, mode.closeDelay, 'trigger-hover');
	const onPath = brnAimOnPath(mode, event.sample);
	return aimWhileCrossing({ ...state, mode: onPath }, onPath, event);
}

export function brnAimWhileOpen(state: OpenState, event: AimEvent, context: BrnPopoverContext): BrnPopoverStep {
	const mode = state.mode;
	if (mode.kind === 'pinned' || mode.phase !== 'crossing') return unchanged(state);
	switch (context.pointerReversal) {
		case 'ignored': {
			return aimWhileCrossing(state, mode, event);
		}
		case 'closes': {
			return reversibleAim(state, mode, event);
		}
	}
}
