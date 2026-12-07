import type { BrnChangeVerdict, BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnPopoverChange, BrnPopoverContext, BrnPopoverStep } from './model/brn-popover-model';
import { nextBrnPopoverState } from './model/brn-popover-transition';

type BrnChangeAsk = 'cancel' | 'hold' | 'decided';

export interface BrnChangeDecision {
	readonly details: BrnPopoverChangeDetails;
	decide(): BrnChangeVerdict;
}

export function brnChangeDecision(request: BrnPopoverChange, holdLater: () => void): BrnChangeDecision {
	const asked = new Set<BrnChangeAsk>();
	return {
		details: {
			open: request.open,
			reason: request.reason,
			trigger: request.trigger,
			cancel: () => {
				if (!asked.has('decided')) asked.add('cancel');
			},
			preventUnmountOnClose: () => {
				if (request.open) return;
				if (asked.has('decided')) holdLater();
				else asked.add('hold');
			},
		},
		decide: () => {
			asked.add('decided');
			if (asked.has('cancel')) return 'cancel';
			return asked.has('hold') ? 'hold' : 'allow';
		},
	};
}

export function brnThenHold(step: BrnPopoverStep, context: BrnPopoverContext): BrnPopoverStep {
	const held = nextBrnPopoverState(step.state, { type: 'hold' }, context);
	return { state: held.state, commands: [...step.commands, ...held.commands], request: step.request };
}
