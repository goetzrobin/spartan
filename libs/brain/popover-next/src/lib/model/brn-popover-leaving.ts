import type { BrnMs } from '@spartan-ng/brain/core/pure';
import type {
	BrnHoverEndReason,
	BrnPopoverCommand,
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

export function leaveHovering(
	state: OpenState,
	mode: HoveringMode,
	closeDelay: BrnMs,
	endReason: BrnHoverEndReason,
): BrnPopoverStep {
	if (mode.phase === 'leaving') {
		return { state: brnReturnGivenUp(state, mode), commands: [CANCEL_SWITCH], request: null };
	}
	return start(state, { kind: 'hovering', phase: 'leaving', returnsTo: 'following', endReason }, closeDelay);
}

export function brnPointerLeaves(state: OpenState, mode: HoveringMode, closeDelay: BrnMs): BrnPopoverStep {
	if (mode.phase === 'leaving') return { state, commands: [CANCEL_SWITCH], request: null };
	const left: LeavingMode = { kind: 'hovering', phase: 'leaving', returnsTo: 'nested', endReason: 'trigger-hover' };
	return start(state, left, closeDelay);
}
