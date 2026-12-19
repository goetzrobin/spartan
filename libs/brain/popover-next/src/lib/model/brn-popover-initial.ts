import { brnEnteringWithParent } from './brn-popover-entering';
import type { BrnPopoverContext, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import type { BrnPopoverInstant } from './brn-popover-press-instant';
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

export function brnInheritingEntry(step: BrnPopoverStep, instant: BrnPopoverInstant | null): BrnPopoverStep {
	if (step.state.kind !== 'open') return step;
	return { ...step, state: { ...step.state, entering: brnEnteringWithParent(step.state.entering, instant) } };
}
