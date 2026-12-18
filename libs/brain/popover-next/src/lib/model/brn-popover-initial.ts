import type { BrnPopoverContext, BrnPopoverState } from './brn-popover-model';
import { openState, programOwner } from './brn-popover-steps';

export function initialBrnPopoverState(open: boolean, context: BrnPopoverContext): BrnPopoverState {
	if (!open) {
		return {
			kind: 'closed',
			openRequested: null,
			lastClose: null,
			lastTrigger: null,
			kept: false,
			pendingOpen: null,
			pressed: null,
			closes: 0,
		};
	}
	return openState(programOwner(context.triggerId, null), false, context, 'impatient', 0);
}
