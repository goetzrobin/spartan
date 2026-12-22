import { fromClosed } from './brn-popover-closed';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { ownerTrigger, programOwner } from './brn-popover-owner';
import { brnReopen } from './brn-popover-reopen';
import { brnSuspendedWhileClosing, fromSuspended } from './brn-popover-suspended';

type SuspendedInput = Extract<BrnPopoverEvent, { type: 'suspended-input' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;
type SuspendedState = Extract<BrnPopoverState, { kind: 'suspended' }>;

const OPEN_INPUT = { type: 'open-input', open: true } as const;

function reopenedInPlace(state: ClosingState, context: BrnPopoverContext): BrnPopoverStep {
	const trigger = ownerTrigger(state.owner);
	const step = brnReopen(state, programOwner(context.triggerId ?? trigger, trigger), context, null, 'impatient');
	return { ...step, commands: [{ type: 'withdraw-report' }, ...step.commands] };
}

function taken(step: BrnPopoverStep, event: SuspendedInput, context: BrnPopoverContext): BrnPopoverStep {
	if (event.suspended || event.open !== true) return step;
	switch (step.state.kind) {
		case 'closed': {
			return fromClosed(step.state, OPEN_INPUT, context);
		}
		case 'closing': {
			return reopenedInPlace(step.state, context);
		}
		case 'open':
		case 'suspended':
		case 'destroyed': {
			return step;
		}
	}
}

export function brnSuspensionWhileSuspended(
	state: SuspendedState,
	event: SuspendedInput,
	context: BrnPopoverContext,
): BrnPopoverStep {
	return taken(fromSuspended(state, event, context), event, context);
}

export function brnSuspensionWhileClosing(
	state: ClosingState,
	event: SuspendedInput,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const step = brnSuspendedWhileClosing(state, event.suspended);
	switch (state.end) {
		case 'closed': {
			return step;
		}
		case 'suspended': {
			return taken(step, event, context);
		}
	}
}
