import type { BrnMs } from '@spartan-ng/brain/core/pure';
import { requestCloseFor, staying } from './brn-popover-close-request';
import { brnLeaveAway, brnReturnGivenUp } from './brn-popover-leaving';
import type {
	BrnCloseCause,
	BrnPinnedSince,
	BrnPinReturn,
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
type HoveringMode = Extract<OpenState['mode'], { kind: 'hovering' }>;
type LeavingMode = Extract<OpenState['mode'], { phase: 'leaving' }>;
type PinLeavingMode = Extract<LeavingMode, { returnsTo: BrnPinReturn }>;

const CANCEL_SWITCH: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-open' };
const CANCEL_CLOSE: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-close' };

function closeNow(state: OpenState, cause: BrnCloseCause, context: BrnPopoverContext): BrnPopoverStep {
	const close = { reason: 'sibling-open', focus: null, cause, by: BRN_BY_REQUEST } as const;
	return requestCloseFor(state, close, context, staying(state));
}

function leaveFor(
	state: OpenState,
	mode: LeavingMode,
	closeDelay: BrnMs,
	commands: readonly BrnPopoverCommand[],
): BrnPopoverStep {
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

function leavingPin(mode: PinnedMode): PinLeavingMode {
	return {
		kind: 'hovering',
		phase: 'leaving',
		returnsTo: `pinned-by-${mode.since}`,
		endReason: 'sibling-open',
		exit: mode.exit,
		source: mode.source,
	};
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
			const mode = { kind: 'hovering', phase: 'leaving', returnsTo: 'following', endReason: 'sibling-open' } as const;
			return leaveFor(state, mode, timing.closeDelay, []);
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
			return leaveFor(state, leavingPin(mode), timing.closeDelay, unpinCommands(state.modality));
		}
	}
}

function siblingHoveredInPhase(
	state: OpenState,
	mode: HoveringMode,
	timing: BrnReleaseTiming,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (mode.phase) {
		case 'leaving': {
			return unchanged(brnReturnGivenUp(state, mode));
		}
		case 'away': {
			return timing.kind === 'now'
				? closeNow(state, 'hover-ended', context)
				: brnLeaveAway(state, mode, timing.closeDelay, 'sibling-open');
		}
		case 'impatient':
		case 'held':
		case 'patient':
		case 'crossing':
		case 'nested':
		case 'interacted': {
			return siblingHoveredWhileHovering(state, timing, context);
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
			return siblingHoveredInPhase(state, mode, timing, context);
		}
		case 'pinned': {
			return siblingHoveredWhilePinned(state, mode, timing, context);
		}
	}
}

function pinOfReturn(returnsTo: BrnPinReturn): BrnPinnedSince {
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

export function brnBackToPin(
	state: OpenState,
	mode: Pick<PinLeavingMode, 'returnsTo' | 'exit' | 'source'>,
): BrnPopoverStep {
	const back: PinnedMode = { ...pinned(pinOfReturn(mode.returnsTo), mode.source), exit: mode.exit };
	return {
		state: { ...state, mode: back },
		commands: [CANCEL_CLOSE, ...pinCommands(state.modality, state.owner, mode.source)],
		request: null,
	};
}
