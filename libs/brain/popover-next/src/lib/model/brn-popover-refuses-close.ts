import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { unchanged } from './brn-popover-steps';

export function brnCloseTaken(
	before: BrnPopoverState,
	event: BrnPopoverEvent,
	step: BrnPopoverStep,
	context: BrnPopoverContext,
): BrnPopoverStep {
	if (step.request === null || step.request.open || event.type === 'owner-close') return step;
	if (!context.refusesClose.includes(step.request.reason)) return step;
	switch (step.refused.kind) {
		case 'unchanged': {
			return unchanged(before);
		}
		case 'not-cancelable': {
			return step;
		}
		case 'step': {
			return { state: step.refused.state, commands: step.refused.commands, request: null };
		}
	}
}
