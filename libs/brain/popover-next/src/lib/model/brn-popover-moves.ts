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
import { ownerSource } from './brn-popover-owner';
import {
	anchorTrigger,
	brnAsked,
	leaveModeCommands,
	ownerTrigger,
	pinCommands,
	pinned,
	programOwner,
	requestClose,
	requestDismiss,
	unchanged,
} from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export function brnProgramMove(state: OpenState, trigger: BrnTriggerId, context: BrnPopoverContext): BrnPopoverStep {
	const current = ownerTrigger(state.owner);
	if (trigger === current) return unchanged(state);
	const request: BrnPopoverChange = { open: true, reason: 'imperative-action', trigger };
	if (context.controlled) return { state, commands: [], ...brnAsked(request) };
	const owner = programOwner(trigger, current);
	const reposition: BrnPopoverCommand = { type: 'start-positioning', anchor: trigger };
	switch (state.mode.kind) {
		case 'hovering': {
			return {
				state: { ...state, owner, switchedFrom: current, mode: pinned('program') },
				commands: [reposition, ...pinCommands(state.modality, owner, null)],
				...brnAsked(request),
			};
		}
		case 'pinned': {
			return {
				state: { ...state, owner, switchedFrom: current, mode: pinned('program') },
				commands: [reposition],
				...brnAsked(request),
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

export function brnContentReplaced(state: OpenState): BrnPopoverStep {
	const anchor = ownerTrigger(state.owner);
	const commands: BrnPopoverCommand[] = [{ type: 'remount-view' }, { type: 'start-positioning', anchor }];
	switch (state.mode.kind) {
		case 'hovering': {
			return { state, commands, request: null };
		}
		case 'pinned': {
			commands.push({ type: 'focus', target: 'popup-initial', trigger: anchor, source: ownerSource(state.owner) });
			return { state, commands, request: null };
		}
	}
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

interface Forgotten {
	readonly state: OpenState;
	readonly commands: readonly BrnPopoverCommand[];
}

function forgetPendingOf(state: OpenState, trigger: BrnTriggerId): Forgotten {
	const mode = state.mode;
	switch (mode.kind) {
		case 'hovering': {
			return { state, commands: [] };
		}
		case 'pinned': {
			if (mode.pendingOpen?.trigger !== trigger) return { state, commands: [] };
			return {
				state: { ...state, mode: { ...mode, pendingOpen: null } },
				commands: [{ type: 'cancel-timer', timer: 'hover-open' }],
			};
		}
	}
}

function closeAfterForgetting(
	forgotten: Forgotten,
	reason: 'disabled' | 'none',
	context: BrnPopoverContext,
): BrnPopoverStep {
	const step = requestDismiss(forgotten.state, reason, context);
	return { ...step, commands: [...forgotten.commands, ...step.commands] };
}

export function brnTriggerRemoved(state: OpenState, trigger: BrnTriggerId, context: BrnPopoverContext): BrnPopoverStep {
	const forgotten = forgetPendingOf(state, trigger);
	if (ownerTrigger(state.owner) !== trigger) return { ...forgotten, request: null };
	const detached: OpenState = { ...forgotten.state, owner: programOwner(null, null, trigger) };
	switch (context.ownerRemoved) {
		case 'keep': {
			return { state: detached, commands: forgotten.commands, request: null };
		}
		case 'close': {
			const step = closeAfterForgetting(forgotten, 'none', context);
			if (step.request === null) return step;
			return { ...step, refused: { kind: 'step', state: detached, commands: forgotten.commands } };
		}
	}
}

export function brnTriggerDisabled(
	state: OpenState,
	trigger: BrnTriggerId,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const forgotten = forgetPendingOf(state, trigger);
	if (ownerTrigger(state.owner) === trigger) return closeAfterForgetting(forgotten, 'disabled', context);
	return { ...forgotten, request: null };
}
