import type { BrnMs } from '@spartan-ng/brain/core/pure';
import { requestClose, requestCloseFor, requestDismiss, requestHoverClose, staying } from './brn-popover-close-request';
import { leaveHovering } from './brn-popover-hover';
import type {
	BrnDismissal,
	BrnParentRelease,
	BrnPopoverChangeReason,
	BrnPopoverContext,
	BrnPopoverState,
	BrnPopoverStep,
	BrnReleaseTiming,
} from './brn-popover-model';
import { BRN_BY_REQUEST, brnHoverEndReason } from './brn-popover-owner';
import { unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type HoveringMode = Extract<OpenState['mode'], { kind: 'hovering' }>;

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

export function dismissWhileOpen(state: OpenState, reason: BrnDismissal, context: BrnPopoverContext): BrnPopoverStep {
	return requestDismiss(state, reason, context);
}

function releaseHovering(
	state: OpenState,
	mode: HoveringMode,
	timing: BrnReleaseTiming,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (timing.kind) {
		case 'now': {
			return requestHoverClose(state, brnHoverEndReason(state.owner), context);
		}
		case 'after-delay': {
			return leaveHovering(state, mode, timing.closeDelay, brnHoverEndReason(state.owner));
		}
	}
}

export function releaseWhileOpen(
	state: OpenState,
	timing: BrnReleaseTiming,
	context: BrnPopoverContext,
	pinned: Extract<BrnPopoverChangeReason, 'none' | 'sibling-open'>,
): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'hovering': {
			return releaseHovering(state, mode, timing, context);
		}
		case 'pinned': {
			const close = { reason: pinned, focus: null, cause: 'dismissed', by: BRN_BY_REQUEST } as const;
			return requestCloseFor(state, close, context, staying(state));
		}
	}
}

export function brnReleaseTimingOf(closeDelay: BrnMs): BrnReleaseTiming {
	return closeDelay === 0 ? { kind: 'now' } : { kind: 'after-delay', closeDelay };
}

export function brnParentReleaseReason(
	release: BrnParentRelease,
): Extract<BrnPopoverChangeReason, 'none' | 'sibling-open'> {
	switch (release) {
		case 'unasked': {
			return 'sibling-open';
		}
		case 'asked': {
			return 'none';
		}
	}
}
