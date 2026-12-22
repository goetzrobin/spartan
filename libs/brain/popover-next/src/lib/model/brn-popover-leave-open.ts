import { brnHoverEnded } from './brn-popover-hover';
import { brnFocusLeaveDismisses, brnLeaveEnd } from './brn-popover-leave';
import type {
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { dismissWhileOpen } from './brn-popover-release';
import { brnUntracked, brnUntrackedByPointer } from './brn-popover-tracking';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type LeaveEvent = Extract<BrnPopoverEvent, { type: 'hover-leave' }>;
type NestedLeave = 'leaves-nested' | 'left-nested' | 'elsewhere';

const CANCEL_SWITCH: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-open' };

function nestedLeave({ mode }: OpenState): NestedLeave {
	if (mode.kind === 'pinned') return 'elsewhere';
	if (mode.phase === 'nested') return 'leaves-nested';
	return mode.phase === 'leaving' && mode.returnsTo === 'nested' ? 'left-nested' : 'elsewhere';
}

function pointerLeaves(state: OpenState, event: LeaveEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (nestedLeave(state)) {
		case 'leaves-nested': {
			return {
				state: {
					...state,
					mode: { kind: 'hovering', phase: 'leaving', returnsTo: 'nested', endReason: 'trigger-hover' },
				},
				commands: [
					CANCEL_SWITCH,
					{ type: 'start-timer', timer: 'hover-close', ms: event.closeDelay, trigger: null },
					{ type: 'track-nested-return', from: event.from },
				],
				request: null,
			};
		}
		case 'left-nested': {
			return { state, commands: [CANCEL_SWITCH], request: null };
		}
		case 'elsewhere': {
			return brnHoverEnded(brnUntrackedByPointer(state, 'hover'), brnLeaveEnd(event), context);
		}
	}
}

function focusLeaves(state: OpenState, event: LeaveEvent, context: BrnPopoverContext): BrnPopoverStep {
	if (brnFocusLeaveDismisses(event, context)) return dismissWhileOpen(state, 'trigger-focus', context);
	const left = nestedLeave(state) === 'left-nested' ? brnUntracked(state) : state;
	return brnHoverEnded(left, brnLeaveEnd(event), context);
}

export function brnLeaveWhileOpen(state: OpenState, event: LeaveEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.via) {
		case 'hover': {
			return pointerLeaves(state, event, context);
		}
		case 'focus': {
			return focusLeaves(state, event, context);
		}
	}
}
