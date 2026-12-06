import { leaveHovering } from './brn-popover-hover';
import type { BrnDismissReason, BrnPopoverContext, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { requestClose, requestDismiss, unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

function focusOutWhilePinned(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	if (!context.closeOnFocusOut) return unchanged(state);
	switch (state.modality.focus) {
		case 'trapped': {
			return unchanged(state);
		}
		case 'free': {
			return requestClose(state, 'focus-out', null, context);
		}
	}
}

export function focusOutWhileOpen(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	switch (state.mode.kind) {
		case 'hovering': {
			return unchanged(state);
		}
		case 'pinned': {
			return focusOutWhilePinned(state, context);
		}
	}
}

export function dismissWhileOpen(
	state: OpenState,
	reason: BrnDismissReason,
	context: BrnPopoverContext,
): BrnPopoverStep {
	return requestDismiss(state, reason, context);
}

export function releaseWhileOpen(state: OpenState, closeDelay: number, context: BrnPopoverContext): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'hovering': {
			return leaveHovering(state, mode, closeDelay);
		}
		case 'pinned': {
			return requestClose(state, 'none', null, context);
		}
	}
}
