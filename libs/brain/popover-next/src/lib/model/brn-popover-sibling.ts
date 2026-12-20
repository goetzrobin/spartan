import type { BrnMs } from '@spartan-ng/brain/core/pure';
import { requestCloseFor, staying } from './brn-popover-close-request';
import type {
	BrnCloseCause,
	BrnLeavingReturn,
	BrnPinnedSince,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverState,
	BrnPopoverStep,
	BrnReleaseTiming,
} from './brn-popover-model';
import { BRN_BY_REQUEST } from './brn-popover-owner';
import { pinCommands, pinned, unchanged, unpinCommands } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type PinnedMode = Extract<OpenState['mode'], { kind: 'pinned' }>;

const CANCEL_SWITCH: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-open' };
const CANCEL_CLOSE: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-close' };

function closeNow(state: OpenState, cause: BrnCloseCause, context: BrnPopoverContext): BrnPopoverStep {
	const close = { reason: 'sibling-open', focus: null, cause, by: BRN_BY_REQUEST } as const;
	return requestCloseFor(state, close, context, staying(state));
}

function leaveFor(
	state: OpenState,
	returnsTo: BrnLeavingReturn,
	closeDelay: BrnMs,
	commands: readonly BrnPopoverCommand[],
): BrnPopoverStep {
	const mode = { kind: 'hovering', phase: 'leaving', returnsTo, endReason: 'sibling-open' } as const;
	return {
		state: { ...state, mode },
		commands: [
			CANCEL_SWITCH,
			...commands,
			{ type: 'start-timer', timer: 'hover-close', ms: closeDelay, trigger: null },
		],
		request: null,
	};
}

function pinReturn(mode: PinnedMode): BrnLeavingReturn {
	return `pinned-by-${mode.since}`;
}

function siblingHoveredWhileHovering(
	state: OpenState,
	timing: BrnReleaseTiming,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (timing.kind) {
		case 'now': {
			return closeNow(state, 'hover-ended', context);
		}
		case 'after-delay': {
			return leaveFor(state, 'following', timing.closeDelay, []);
		}
	}
}

function siblingHoveredWhilePinned(
	state: OpenState,
	mode: PinnedMode,
	timing: BrnReleaseTiming,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (timing.kind) {
		case 'now': {
			return closeNow(state, 'dismissed', context);
		}
		case 'after-delay': {
			return leaveFor(state, pinReturn(mode), timing.closeDelay, unpinCommands(state.modality));
		}
	}
}

export function brnSiblingHoveredWhileOpen(
	state: OpenState,
	timing: BrnReleaseTiming,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'hovering': {
			return mode.phase === 'leaving' ? unchanged(state) : siblingHoveredWhileHovering(state, timing, context);
		}
		case 'pinned': {
			return siblingHoveredWhilePinned(state, mode, timing, context);
		}
	}
}

function pinOfReturn(returnsTo: Exclude<BrnLeavingReturn, 'following'>): BrnPinnedSince {
	switch (returnsTo) {
		case 'pinned-by-program': {
			return 'program';
		}
		case 'pinned-by-trigger-press': {
			return 'trigger-press';
		}
		case 'pinned-by-early-click': {
			return 'early-click';
		}
		case 'pinned-by-popup-press': {
			return 'popup-press';
		}
	}
}

export function brnBackToPin(state: OpenState, returnsTo: Exclude<BrnLeavingReturn, 'following'>): BrnPopoverStep {
	return {
		state: { ...state, mode: pinned(pinOfReturn(returnsTo)) },
		commands: [CANCEL_CLOSE, ...pinCommands(state.modality, state.owner, null)],
		request: null,
	};
}
