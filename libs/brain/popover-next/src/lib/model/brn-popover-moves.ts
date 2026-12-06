import type {
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
} from './brn-popover-model';
import {
	anchorTrigger,
	brnModalApplies,
	modalOff,
	modalOn,
	ownerTrigger,
	programOwner,
	requestClose,
	unchanged,
} from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export function brnProgramMove(state: OpenState, trigger: BrnTriggerId, context: BrnPopoverContext): BrnPopoverStep {
	const current = ownerTrigger(state.owner);
	if (trigger === current) return unchanged(state);
	const request: BrnPopoverChange = { open: true, reason: 'imperative-action', trigger };
	if (context.controlled) return { state, commands: [], request };
	const owner = programOwner(trigger, current);
	const commands: BrnPopoverCommand[] = [{ type: 'start-positioning', anchor: trigger }];
	if (!brnModalApplies(state)) commands.push(...modalOn(context, owner, null));
	return { state: { ...state, owner, switchedFrom: current, hover: null, hoverPending: null }, commands, request };
}

export function brnOwnerGone(state: OpenState, trigger: BrnTriggerId, context: BrnPopoverContext): BrnPopoverStep {
	if (anchorTrigger(state.owner) !== trigger) return unchanged(state);
	const orphan = { ...state, owner: programOwner(null, null, trigger) };
	return requestClose(orphan, 'none', null, context);
}

export function brnTeardown(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	const commands: BrnPopoverCommand[] = [{ type: 'leave-tree' }];
	if (brnModalApplies(state)) commands.push(...modalOff(context));
	commands.push({ type: 'stop-positioning' }, { type: 'unmount-view' });
	return { state: { kind: 'destroyed' }, commands, request: null };
}
