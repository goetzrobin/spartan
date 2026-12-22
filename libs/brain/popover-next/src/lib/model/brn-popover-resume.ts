import { fromClosed } from './brn-popover-closed';
import { fromClosing } from './brn-popover-closing';
import { brnWithoutKeptOwner } from './brn-popover-kept-owner';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { brnSuspendedWhileClosing, fromSuspended } from './brn-popover-suspended';

type SuspendedInput = Extract<BrnPopoverEvent, { type: 'suspended-input' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;
type SuspendedState = Extract<BrnPopoverState, { kind: 'suspended' }>;

const OPEN_INPUT = { type: 'open-input', open: true } as const;

function taken(step: BrnPopoverStep, event: SuspendedInput, context: BrnPopoverContext): BrnPopoverStep {
	if (event.suspended || event.open !== true) return step;
	switch (step.state.kind) {
		case 'closed': {
			return fromClosed(step.state, OPEN_INPUT, context);
		}
		case 'closing': {
			return fromClosing(step.state, OPEN_INPUT, context);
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
	switch (state.end) {
		case 'closed': {
			return brnSuspendedWhileClosing(state, event.suspended);
		}
		case 'suspended': {
			const forgotten = { ...state, by: brnWithoutKeptOwner(state.by) };
			return taken(brnSuspendedWhileClosing(forgotten, event.suspended), event, context);
		}
	}
}
