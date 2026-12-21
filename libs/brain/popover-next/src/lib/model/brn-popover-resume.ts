import { fromClosed } from './brn-popover-closed';
import { fromClosing } from './brn-popover-closing';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import {
	brnCloseInputAnswered,
	brnSuspendedWhileClosing,
	brnSuspensionAnswered,
	fromSuspended,
} from './brn-popover-suspended';

type SuspendedInput = Extract<BrnPopoverEvent, { type: 'suspended-input' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;
type SuspendedState = Extract<BrnPopoverState, { kind: 'suspended' }>;

const OPEN_INPUT = { type: 'open-input', open: true } as const;

function taken(step: BrnPopoverStep, event: SuspendedInput, context: BrnPopoverContext): BrnPopoverStep {
	if (event.suspended) return step;
	switch (step.state.kind) {
		case 'closed': {
			if (event.open !== true) return { ...step, state: brnSuspensionAnswered(step.state) };
			return fromClosed(step.state, OPEN_INPUT, context);
		}
		case 'closing': {
			if (event.open !== true) return { ...step, state: brnCloseInputAnswered(step.state) };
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
