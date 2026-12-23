import { requestCloseFor } from './brn-popover-close-request';
import type { BrnBesideFocus } from './brn-popover-focus-model';
import type { BrnPopoverCommand, BrnPopoverContext, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { BRN_BY_REQUEST, ownerTrigger } from './brn-popover-owner';
import { unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export function brnFocusBeside(state: OpenState, target: BrnBesideFocus): BrnPopoverCommand {
	return { type: 'focus', target, when: 'always', trigger: ownerTrigger(state.owner), source: { kind: 'tab' } };
}

export function brnTabOut(state: OpenState, target: BrnBesideFocus, context: BrnPopoverContext): BrnPopoverStep {
	const leaving: OpenState = { ...state, tabbingOut: 'yes' };
	const move = brnFocusBeside(state, target);
	const focus = context.controlled ? ({ target, when: 'lost-in-family' } as const) : target;
	const step = requestCloseFor(
		leaving,
		{ reason: 'focus-out', focus, cause: 'dismissed', by: BRN_BY_REQUEST },
		context,
		{ state: leaving, commands: [move] },
	);
	return context.controlled ? { ...step, commands: [...step.commands, move] } : step;
}

export function brnFocusBesideFinished(state: OpenState): BrnPopoverStep {
	return unchanged(state.tabbingOut === 'yes' ? { ...state, tabbingOut: 'no' } : state);
}
