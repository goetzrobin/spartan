import type {
	BrnHoverVia,
	BrnPopoverCommand,
	BrnPopoverMode,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type HoveringMode = Extract<BrnPopoverMode, { kind: 'hovering' }>;
type LeavingMode = Extract<HoveringMode, { phase: 'leaving' }>;
type Move = Pick<BrnPopoverStep, 'state' | 'commands'>;

const STOP_TRACKING: BrnPopoverCommand = { type: 'stop-hover-exit-tracking' };
const TRACK_RETURN: BrnPopoverCommand = { type: 'track-nested-return' };
const STOP_RETURN: BrnPopoverCommand = { type: 'stop-nested-return' };
const CANCEL_INTENT: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-intent' };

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

function untrackedLeaving(mode: LeavingMode): LeavingMode {
	switch (mode.returnsTo) {
		case 'following':
		case 'nested': {
			return mode;
		}
		case 'pinned-by-program':
		case 'pinned-by-trigger-press':
		case 'pinned-by-early-click':
		case 'pinned-by-popup-press': {
			return { ...mode, exit: 'untracked' };
		}
	}
}

function untrackedHovering(mode: HoveringMode): BrnPopoverMode {
	switch (mode.phase) {
		case 'crossing':
		case 'nested': {
			return { kind: 'hovering', phase: mode.patience };
		}
		case 'leaving': {
			return untrackedLeaving(mode);
		}
		case 'impatient':
		case 'held':
		case 'patient':
		case 'interacted':
		case 'away': {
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

function leavingTracked(mode: LeavingMode): boolean {
	switch (mode.returnsTo) {
		case 'following':
		case 'nested': {
			return false;
		}
		case 'pinned-by-program':
		case 'pinned-by-trigger-press':
		case 'pinned-by-early-click':
		case 'pinned-by-popup-press': {
			return mode.exit === 'tracked';
		}
	}
}

function hoveringTracked(mode: HoveringMode): boolean {
	switch (mode.phase) {
		case 'crossing':
		case 'nested': {
			return true;
		}
		case 'leaving': {
			return leavingTracked(mode);
		}
		case 'impatient':
		case 'held':
		case 'patient':
		case 'interacted': {
			return false;
		}
		case 'away': {
			return mode.until.kind === 'pointer-moved';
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

function awaitsReturn(state: BrnPopoverState): boolean {
	if (state.kind !== 'open' || state.mode.kind === 'pinned') return false;
	if (state.mode.phase === 'away') return state.mode.until.kind === 'nested-closed';
	return state.mode.phase === 'leaving' && state.mode.returnsTo === 'nested';
}

export function brnReturnSettled<M extends Move>(before: BrnPopoverState, move: M): M {
	const awaited = awaitsReturn(before);
	if (awaited === awaitsReturn(move.state) || tracked(move.state)) return move;
	return { ...move, commands: [...move.commands, awaited ? STOP_RETURN : TRACK_RETURN] };
}
