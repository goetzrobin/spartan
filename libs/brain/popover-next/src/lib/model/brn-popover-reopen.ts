import type {
	BrnPatienceAtOpen,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverOwner,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { brnAsked, openState, openingCommands, ownerTrigger } from './brn-popover-steps';

type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;

export function brnReopen(
	state: ClosingState,
	owner: BrnPopoverOwner,
	context: BrnPopoverContext,
	request: BrnPopoverChange | null,
	patience: BrnPatienceAtOpen,
): BrnPopoverStep {
	const anchor = ownerTrigger(owner);
	const commands: BrnPopoverCommand[] =
		anchor === ownerTrigger(state.owner) ? [] : [{ type: 'start-positioning', anchor }];
	const opened = openState(owner, false, context, patience, state.closes);
	commands.push(...openingCommands(opened, null, context));
	return { state: opened, commands, ...brnAsked(request) };
}

function brnAskToReopen(state: ClosingState, owner: BrnPopoverOwner, request: BrnPopoverChange): BrnPopoverStep {
	return { state: { ...state, openRequested: owner, pressed: null }, commands: [], ...brnAsked(request) };
}

export function brnAskOrReopen(
	state: ClosingState,
	owner: BrnPopoverOwner,
	request: BrnPopoverChange,
	context: BrnPopoverContext,
): BrnPopoverStep {
	return context.controlled
		? brnAskToReopen(state, owner, request)
		: brnReopen(state, owner, context, request, 'impatient');
}
