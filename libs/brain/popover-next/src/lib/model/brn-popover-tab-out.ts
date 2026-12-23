import { requestCloseFor } from './brn-popover-close-request';
import type { BrnPopoverCommand, BrnPopoverContext, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { BRN_BY_REQUEST, ownerTrigger } from './brn-popover-owner';
import { unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export type BrnBesideTrigger = 'before-trigger' | 'after-trigger';

export function brnFocusBeside(state: OpenState, target: BrnBesideTrigger): BrnPopoverCommand {
	return { type: 'focus', target, when: 'always', trigger: ownerTrigger(state.owner), source: { kind: 'tab' } };
}

export function brnTabOut(state: OpenState, target: BrnBesideTrigger, context: BrnPopoverContext): BrnPopoverStep {
	const leaving: OpenState = { ...state, tabbingOut: 'yes' };
	const move = brnFocusBeside(state, target);
	const step = requestCloseFor(
		leaving,
		{ reason: 'focus-out', focus: target, cause: 'dismissed', by: BRN_BY_REQUEST },
		context,
		{ state: leaving, commands: [move] },
	);
	return context.controlled ? { ...step, commands: [...step.commands, move] } : step;
}

export function brnTabOutFinished(state: OpenState): BrnPopoverStep {
	return state.tabbingOut === 'no' ? unchanged(state) : unchanged({ ...state, tabbingOut: 'no' });
}
