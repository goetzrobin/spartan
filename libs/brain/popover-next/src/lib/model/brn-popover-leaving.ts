import type { BrnMs } from '@spartan-ng/brain/core/pure';
import type { BrnAwayMode, BrnAwayUntil } from './brn-popover-leaving-model';
import type {
	BrnHoverEndReason,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverMode,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type HoveringMode = Extract<BrnPopoverMode, { kind: 'hovering' }>;
type LeavingMode = Extract<HoveringMode, { phase: 'leaving' }>;

const CANCEL_SWITCH: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-open' };

function start(state: OpenState, mode: LeavingMode, closeDelay: BrnMs): BrnPopoverStep {
	return {
		state: { ...state, mode },
		commands: [CANCEL_SWITCH, { type: 'start-timer', timer: 'hover-close', ms: closeDelay, trigger: null }],
		request: null,
	};
}

export function brnReturnGivenUp(state: OpenState, mode: LeavingMode): OpenState {
	switch (mode.returnsTo) {
		case 'nested': {
			return { ...state, mode: { ...mode, returnsTo: 'following' } };
		}
		case 'following':
		case 'pinned-by-program':
		case 'pinned-by-trigger-press':
		case 'pinned-by-early-click':
		case 'pinned-by-popup-press': {
			return state;
		}
	}
}

function leavingFrom(mode: BrnAwayMode, endReason: BrnHoverEndReason): LeavingMode {
	switch (mode.returnsTo) {
		case 'following': {
			return { kind: 'hovering', phase: 'leaving', returnsTo: 'following', endReason };
		}
		case 'pinned-by-program': {
			const { exit, source } = mode;
			return { kind: 'hovering', phase: 'leaving', returnsTo: 'pinned-by-program', endReason, exit, source };
		}
	}
}

export function brnLeaveAway(
	state: OpenState,
	mode: BrnAwayMode,
	closeDelay: BrnMs,
	endReason: BrnHoverEndReason,
): BrnPopoverStep {
	return start(state, leavingFrom(mode, endReason), closeDelay);
}

export function leaveHovering(
	state: OpenState,
	mode: HoveringMode,
	closeDelay: BrnMs,
	endReason: BrnHoverEndReason,
): BrnPopoverStep {
	switch (mode.phase) {
		case 'leaving': {
			return { state: brnReturnGivenUp(state, mode), commands: [CANCEL_SWITCH], request: null };
		}
		case 'away': {
			return brnLeaveAway(state, mode, closeDelay, endReason);
		}
		case 'impatient':
		case 'held':
		case 'patient':
		case 'crossing':
		case 'nested':
		case 'interacted': {
			return start(state, { kind: 'hovering', phase: 'leaving', returnsTo: 'following', endReason }, closeDelay);
		}
	}
}

function pointerLeft(state: OpenState, closeDelay: BrnMs): BrnPopoverStep {
	const left: LeavingMode = { kind: 'hovering', phase: 'leaving', returnsTo: 'nested', endReason: 'trigger-hover' };
	return start(state, left, closeDelay);
}

function awayOrLeaving(state: OpenState, closeDelay: BrnMs, context: BrnPopoverContext): BrnPopoverStep {
	if (context.nestedOpen.length === 0) return pointerLeft(state, closeDelay);
	const until: BrnAwayUntil = { kind: 'nested-closed', nested: context.nestedOpen };
	return brnGoAway(state, { kind: 'hovering', phase: 'away', until, returnsTo: 'following' });
}

function movedAway(state: OpenState, mode: BrnAwayMode, closeDelay: BrnMs, context: BrnPopoverContext): BrnPopoverStep {
	if (context.nestedOpen.length > 0) {
		return brnGoAway(state, { ...mode, until: { kind: 'nested-closed', nested: context.nestedOpen } });
	}
	switch (mode.returnsTo) {
		case 'following': {
			return pointerLeft(state, closeDelay);
		}
		case 'pinned-by-program': {
			return brnLeaveAway(state, mode, closeDelay, 'trigger-hover');
		}
	}
}

function pointerStaysAway(
	state: OpenState,
	mode: BrnAwayMode,
	closeDelay: BrnMs,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (mode.until.kind) {
		case 'nested-closed': {
			return { state, commands: [CANCEL_SWITCH], request: null };
		}
		case 'pointer-moved': {
			return movedAway(state, mode, closeDelay, context);
		}
	}
}

export function brnGoAway(state: OpenState, mode: BrnAwayMode, ...commands: BrnPopoverCommand[]): BrnPopoverStep {
	return { state: { ...state, mode }, commands: [CANCEL_SWITCH, ...commands], request: null };
}

export function brnPointerLeaves(
	state: OpenState,
	mode: HoveringMode,
	closeDelay: BrnMs,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (mode.phase) {
		case 'leaving': {
			return { state, commands: [CANCEL_SWITCH], request: null };
		}
		case 'away': {
			return pointerStaysAway(state, mode, closeDelay, context);
		}
		case 'impatient':
		case 'held':
		case 'patient':
		case 'crossing':
		case 'nested':
		case 'interacted': {
			return awayOrLeaving(state, closeDelay, context);
		}
	}
}
