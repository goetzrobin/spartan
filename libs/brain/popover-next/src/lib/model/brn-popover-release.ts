import { leaveHovering } from './brn-popover-hover';
import type { BrnPopoverContext, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { requestClose, requestHoverClose, unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export function focusOutWhileOpen(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'hovering': {
			return unchanged(state);
		}
		case 'pinned': {
			switch (state.modality.focus) {
				case 'trapped': {
					return unchanged(state);
				}
				case 'free': {
					return requestClose(state, 'focus-out', null, context);
				}
			}
		}
	}
}

export function dismissWhileOpen(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	switch (state.mode.kind) {
		case 'hovering': {
			return requestHoverClose(state, context);
		}
		case 'pinned': {
			return requestClose(state, 'focus-out', null, context);
		}
	}
}

export function releaseWhileOpen(state: OpenState, closeDelay: number, context: BrnPopoverContext): BrnPopoverStep {
	const mode = state.mode;
	switch (mode.kind) {
		case 'hovering': {
			return leaveHovering(state, mode, closeDelay);
		}
		case 'pinned': {
			return focusOutWhileOpen(state, context);
		}
	}
}
