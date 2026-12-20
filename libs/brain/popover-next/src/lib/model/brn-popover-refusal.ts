import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { brnWithOwnerChange } from './brn-popover-owner-change';
import { brnSettled } from './brn-popover-settle';

export function brnRefusalSettled(
	before: BrnPopoverState,
	event: BrnPopoverEvent,
	step: BrnPopoverStep,
	context: BrnPopoverContext,
): BrnPopoverStep {
	if (step.request === null) return step;
	switch (step.refused.kind) {
		case 'unchanged':
		case 'not-cancelable': {
			return step;
		}
		case 'step': {
			const refused = brnSettled(before, event, step.refused, context);
			return {
				...step,
				refused: { ...refused, commands: brnWithOwnerChange(before, refused.state, event, refused.commands) },
			};
		}
	}
}
