import type { BrnMs } from '@spartan-ng/brain/core/pure';
import { requestCloseFor, staying } from './brn-popover-close-request';
import type {
	BrnCloseCause,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { BRN_BY_REQUEST } from './brn-popover-owner';
import { unchanged, unpinCommands } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

const CANCEL_SWITCH: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-open' };

function closeNow(state: OpenState, cause: BrnCloseCause, context: BrnPopoverContext): BrnPopoverStep {
	const close = { reason: 'sibling-open', focus: null, cause, by: BRN_BY_REQUEST } as const;
	return requestCloseFor(state, close, context, staying(state));
}

function leaveFor(state: OpenState, closeDelay: BrnMs, commands: readonly BrnPopoverCommand[]): BrnPopoverStep {
	const mode = { kind: 'hovering', phase: 'leaving', returnsTo: 'following', endReason: 'sibling-open' } as const;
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

export function brnSiblingHoveredWhileOpen(
	state: OpenState,
	closeDelay: BrnMs,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'hovering': {
			if (mode.phase === 'leaving') return unchanged(state);
			return closeDelay === 0 ? closeNow(state, 'hover-ended', context) : leaveFor(state, closeDelay, []);
		}
		case 'pinned': {
			if (closeDelay === 0) return closeNow(state, 'dismissed', context);
			return leaveFor(state, closeDelay, unpinCommands(state.modality));
		}
	}
}
