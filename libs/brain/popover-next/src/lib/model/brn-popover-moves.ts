import { requestClose, requestDismissOr, type BrnCloseStay } from './brn-popover-close-request';
import type { BrnPressedControl } from './brn-popover-focus-model';
import type {
	BrnFocusScope,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverModality,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
	BrnTriggerTarget,
} from './brn-popover-model';
import { ownerSource } from './brn-popover-owner';
import {
	anchorTrigger,
	brnAsked,
	brnHoldsFocus,
	initialFocus,
	leaveModeCommands,
	ownerTrigger,
	pinCommands,
	pinned,
	programOwner,
	unchanged,
	type BrnCloseFocus,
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
				state: { ...state, owner, switchedFrom: current, mode: pinned('program', null) },
				commands: [reposition, ...pinCommands(state.modality, owner, null)],
				...brnAsked(request),
			};
		}
		case 'pinned': {
			return {
				state: { ...state, owner, switchedFrom: current, mode: pinned('program', state.mode.source) },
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

export function brnOriginRemoved(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	switch (context.ownerRemoved) {
		case 'keep':
		case 'close': {
			return unchanged(state);
		}
		case 'follow-origin': {
			const trigger = anchorTrigger(state.owner);
			if (trigger === null) return unchanged(state);
			const step = requestClose({ ...state, owner: programOwner(null, null, trigger) }, 'none', null, context);
			return step.request === null ? step : { ...step, request: { ...step.request, trigger } };
		}
	}
}

export function brnTeardown(state: OpenState): BrnPopoverStep {
	const commands: BrnPopoverCommand[] = [
		{ type: 'leave-tree' },
		{ type: 'cancel-focus-frame' },
		...leaveModeCommands(state),
		{ type: 'stop-positioning' },
		{ type: 'unmount-view' },
	];
	return { state: { kind: 'destroyed' }, commands, request: null };
}

export function brnContentReplaced(state: OpenState): BrnPopoverStep {
	const anchor = ownerTrigger(state.owner);
	const commands: BrnPopoverCommand[] = [{ type: 'remount-view' }, { type: 'start-positioning', anchor }];
	return { state, commands: brnHoldsFocus(state) ? [...commands, initialFocus(state.owner)] : commands, request: null };
}

function focusWithCloseParts(modality: BrnPopoverModality, closePart: boolean): BrnFocusScope {
	if (modality.modal !== true) return modality.focus;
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

function forgetPendingOf(state: OpenState, trigger: BrnTriggerId): BrnCloseStay {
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
	forgotten: BrnCloseStay,
	reason: 'disabled' | 'none',
	context: BrnPopoverContext,
	stay: BrnCloseStay,
): BrnPopoverStep {
	const step = requestDismissOr(forgotten.state, reason, context, stay);
	return { ...step, commands: [...forgotten.commands, ...step.commands] };
}

function removedOwnerOutcome(state: OpenState, context: BrnPopoverContext): BrnPopoverContext['ownerRemoved'] {
	return state.pendingTrigger === null ? context.ownerRemoved : 'keep';
}

export function brnTriggerRemoved(state: OpenState, trigger: BrnTriggerId, context: BrnPopoverContext): BrnPopoverStep {
	const forgotten = forgetPendingOf(state, trigger);
	if (ownerTrigger(state.owner) !== trigger) return { ...forgotten, request: null };
	const detached: OpenState = { ...forgotten.state, owner: programOwner(null, null, trigger) };
	switch (removedOwnerOutcome(state, context)) {
		case 'keep':
		case 'follow-origin': {
			return { state: detached, commands: forgotten.commands, request: null };
		}
		case 'close': {
			return closeAfterForgetting(forgotten, 'none', context, { state: detached, commands: forgotten.commands });
		}
	}
}

/** The trigger was removed and another one has its id now, so an owner that is kept stays as it is. */
export function brnTriggerReplaced(
	state: OpenState,
	trigger: BrnTriggerId,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const forgotten = forgetPendingOf(state, trigger);
	if (ownerTrigger(state.owner) !== trigger) return { ...forgotten, request: null };
	switch (removedOwnerOutcome(state, context)) {
		case 'keep':
		case 'follow-origin': {
			return { ...forgotten, request: null };
		}
		case 'close': {
			return closeAfterForgetting(forgotten, 'none', context, forgotten);
		}
	}
}

export function brnTriggerDisabled(
	state: OpenState,
	trigger: BrnTriggerId,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const forgotten = forgetPendingOf(state, trigger);
	if (ownerTrigger(state.owner) === trigger) return closeAfterForgetting(forgotten, 'disabled', context, forgotten);
	return { ...forgotten, request: null };
}

export function brnTriggerIdInput(state: OpenState, target: BrnTriggerTarget): BrnPopoverStep {
	const settled: OpenState = { ...state, pendingTrigger: null };
	switch (target.kind) {
		case 'none': {
			return moveOwner(settled, null, null);
		}
		case 'mounted': {
			return moveOwner(settled, target.trigger, null);
		}
		case 'unmounted': {
			return unchanged({ ...state, pendingTrigger: target.trigger });
		}
	}
}

export function brnAnchorPressed(state: OpenState, pressed: BrnPressedControl): BrnPopoverStep {
	const commands: BrnPopoverCommand[] = [{ type: 'remember-pressed', pressed }];
	if (state.mode.kind === 'pinned') {
		const trigger = ownerTrigger(state.owner);
		commands.push({
			type: 'focus',
			target: 'popup-initial',
			when: 'lost',
			trigger,
			source: ownerSource(state.owner),
		});
	}
	return { state, commands, request: null };
}

export function brnOutsidePressFocus(pressed: BrnPressedControl): BrnCloseFocus {
	switch (pressed.kind) {
		case 'control': {
			return { target: 'pressed-control', control: pressed.element };
		}
		case 'none': {
			return 'final';
		}
	}
}

export function brnTriggerMounted(state: OpenState, trigger: BrnTriggerId): BrnPopoverStep {
	if (state.pendingTrigger !== trigger) return unchanged(state);
	return moveOwner({ ...state, pendingTrigger: null }, trigger, null);
}

function moveOwner(state: OpenState, trigger: BrnTriggerId | null, request: BrnPopoverChange | null): BrnPopoverStep {
	const current = ownerTrigger(state.owner);
	if (trigger === current) return unchanged(state);
	return {
		state: { ...state, owner: programOwner(trigger, null), switchedFrom: current },
		commands: [{ type: 'start-positioning', anchor: trigger }],
		...brnAsked(request),
	};
}
