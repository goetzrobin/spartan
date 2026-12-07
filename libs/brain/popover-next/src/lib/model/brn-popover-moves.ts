import type {
	BrnFocusScope,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverModality,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
} from './brn-popover-model';
import {
	anchorTrigger,
	leaveModeCommands,
	ownerTrigger,
	pinCommands,
	pinned,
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
	const reposition: BrnPopoverCommand = { type: 'start-positioning', anchor: trigger };
	switch (state.mode.kind) {
		case 'hovering': {
			return {
				state: { ...state, owner, switchedFrom: current, mode: pinned('program') },
				commands: [reposition, ...pinCommands(state.modality, owner, null)],
				request,
			};
		}
		case 'pinned': {
			return {
				state: { ...state, owner, switchedFrom: current, mode: pinned('program') },
				commands: [reposition],
				request,
			};
		}
	}
}

export function brnOwnerGone(state: OpenState, trigger: BrnTriggerId, context: BrnPopoverContext): BrnPopoverStep {
	if (anchorTrigger(state.owner) !== trigger) return unchanged(state);
	const orphan = { ...state, owner: programOwner(null, null, trigger) };
	return requestClose(orphan, 'none', null, context);
}

export function brnTeardown(state: OpenState): BrnPopoverStep {
	const commands: BrnPopoverCommand[] = [
		{ type: 'leave-tree' },
		...leaveModeCommands(state),
		{ type: 'stop-positioning' },
		{ type: 'unmount-view' },
	];
	return { state: { kind: 'destroyed' }, commands, request: null };
}

function focusWithCloseParts(modality: BrnPopoverModality, closePart: boolean): BrnFocusScope {
	if (!modality.blocksPage) return modality.focus;
	return closePart ? 'trapped' : 'free';
}

export function brnClosePartsChanged(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	const focus = focusWithCloseParts(state.modality, context.closePart);
	const next: OpenState = { ...state, modality: { ...state.modality, focus } };
	switch (state.mode.kind) {
		case 'hovering': {
			return unchanged(next);
		}
		case 'pinned': {
			const command: BrnPopoverCommand = { type: focus === 'trapped' ? 'make-outside-inert' : 'restore-outside' };
			return { state: next, commands: [command], request: null };
		}
	}
}

function forgetRemovedPending(state: OpenState, trigger: BrnTriggerId): OpenState {
	const mode = state.mode;
	switch (mode.kind) {
		case 'hovering': {
			return state;
		}
		case 'pinned': {
			return mode.pendingOpen?.trigger === trigger ? { ...state, mode: { ...mode, pendingOpen: null } } : state;
		}
	}
}

export function brnTriggerRemoved(state: OpenState, trigger: BrnTriggerId): BrnPopoverStep {
	const settled = forgetRemovedPending(state, trigger);
	const commands: BrnPopoverCommand[] = settled === state ? [] : [{ type: 'cancel-timer', timer: 'hover-open' }];
	if (ownerTrigger(state.owner) !== trigger) return { state: settled, commands, request: null };
	return { state: { ...settled, owner: programOwner(null, null, trigger) }, commands, request: null };
}
