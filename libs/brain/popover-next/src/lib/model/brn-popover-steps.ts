import type {
	BrnCloseRequest,
	BrnDismissal,
	BrnFocusScope,
	BrnFocusTarget,
	BrnHoverEndReason,
	BrnPinnedSince,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverInput,
	BrnPopoverModality,
	BrnPopoverMode,
	BrnPopoverOwner,
	BrnPopoverReason,
	BrnPopoverRefusal,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerGesture,
	BrnTriggerId,
	BrnTriggerPress,
} from './brn-popover-model';
import { ownerInput, ownerTrigger, programOwner } from './brn-popover-owner';
import { brnLockCommands, brnScrollLock } from './brn-popover-scroll-lock';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
export type PinnedMode = Extract<BrnPopoverMode, { kind: 'pinned' }>;

export type BrnStateEvent = Exclude<
	BrnPopoverEvent,
	{ type: 'trigger-renamed' | 'trigger-recycled' | 'payload-changed' }
>;

export type BrnCloseFocus = BrnFocusTarget | 'final' | null;

export const BRN_PATIENT_CLICK_MS = 500;

export {
	anchorTrigger,
	brnAreaOwner,
	brnHandsOverOnHover,
	brnHoverEndReason,
	brnHoverOwner,
	brnHoverReason,
	brnPressOwner,
	ownerInput,
	ownerTrigger,
	programOwner,
} from './brn-popover-owner';

export function opensAtOnce(enter: Pick<Extract<BrnPopoverEvent, { type: 'hover-enter' }>, 'delay' | 'warm'>): boolean {
	return enter.delay === 0 || enter.warm;
}

export function brnAsked(
	request: BrnPopoverChange | null,
): { request: null } | { request: BrnPopoverChange; refused: BrnPopoverRefusal } {
	return request === null ? { request } : { request, refused: { kind: 'unchanged' } };
}

export function brnPressOf(context: BrnPopoverContext, trigger: BrnTriggerId): BrnTriggerPress {
	if (context.disabledTriggers.has(trigger)) return 'ignored';
	return context.triggerPress.get(trigger) ?? context.unlistedTriggerPress;
}

export function unchanged(state: BrnPopoverState): BrnPopoverStep {
	return { state, commands: [], request: null };
}

function focusScope(context: BrnPopoverContext): BrnFocusScope {
	if (context.modal === 'trap-focus') return 'trapped';
	if (!context.modal) return 'free';
	return context.closePart ? 'trapped' : 'free';
}

export function brnModality(context: BrnPopoverContext): BrnPopoverModality {
	return { focus: focusScope(context), blocksPage: context.modal === true, scrollLock: brnScrollLock(context) };
}

export function pinned(since: BrnPinnedSince): PinnedMode {
	return { kind: 'pinned', since, pendingOpen: null };
}

function gestureModeAtOpen(gesture: BrnTriggerGesture): BrnPopoverMode {
	switch (gesture.kind) {
		case 'hover': {
			return { kind: 'hovering', phase: 'impatient' };
		}
		case 'press': {
			return pinned('trigger-press');
		}
	}
}

function modeAtOpen(owner: BrnPopoverOwner): BrnPopoverMode {
	switch (owner.kind) {
		case 'trigger': {
			return gestureModeAtOpen(owner.gesture);
		}
		case 'program': {
			return pinned('program');
		}
		case 'area': {
			return pinned('trigger-press');
		}
	}
}

export function openState(
	owner: BrnPopoverOwner,
	entering: boolean,
	context: BrnPopoverContext,
	closes: number,
): OpenState {
	const mode = modeAtOpen(owner);
	return {
		kind: 'open',
		owner,
		closeRequested: null,
		entering,
		switchedFrom: null,
		modality: brnModality(context),
		mode,
		closes,
	};
}

export function pinCommands(
	modality: BrnPopoverModality,
	owner: BrnPopoverOwner,
	input: BrnPopoverInput | null,
): BrnPopoverCommand[] {
	const commands: BrnPopoverCommand[] = brnLockCommands(modality.scrollLock, input);
	if (modality.blocksPage) commands.push({ type: 'show-backdrop', cutout: ownerTrigger(owner) });
	if (modality.focus === 'trapped') commands.push({ type: 'make-outside-inert' });
	return commands;
}

export function unpinCommands(modality: BrnPopoverModality): BrnPopoverCommand[] {
	const commands: BrnPopoverCommand[] = [];
	if (modality.scrollLock !== 'none') commands.push({ type: 'unlock-scroll' });
	if (modality.blocksPage) commands.push({ type: 'hide-backdrop' });
	if (modality.focus === 'trapped') commands.push({ type: 'restore-outside' });
	return commands;
}

export function leaveModeCommands(state: OpenState): BrnPopoverCommand[] {
	switch (state.mode.kind) {
		case 'hovering': {
			return [];
		}
		case 'pinned': {
			return unpinCommands(state.modality);
		}
	}
}

export function openingCommands(state: OpenState, view: 'mount-view' | 'show-view' | null): BrnPopoverCommand[] {
	const { owner, mode } = state;
	const commands: BrnPopoverCommand[] = [];
	if (view) {
		commands.push({ type: view }, { type: 'start-positioning', anchor: ownerTrigger(owner) });
	}
	commands.push({ type: 'enter-tree' });
	switch (mode.kind) {
		case 'hovering': {
			commands.push({ type: 'start-timer', timer: 'patient-click', ms: BRN_PATIENT_CLICK_MS, trigger: null });
			return commands;
		}
		case 'pinned': {
			commands.push(...pinCommands(state.modality, owner, ownerInput(owner)));
			commands.push({ type: 'focus', target: 'popup-initial', trigger: ownerTrigger(owner), input: ownerInput(owner) });
			return commands;
		}
	}
}

function finalFocus(owner: BrnPopoverOwner, reason: BrnPopoverReason, context: BrnPopoverContext): BrnPopoverCommand[] {
	if (context.finalFocus === 'none') return [];
	if (context.finalFocus === 'custom') return [{ type: 'focus-final', reason, trigger: ownerTrigger(owner) }];
	switch (owner.kind) {
		case 'trigger': {
			return [{ type: 'focus', target: 'trigger', trigger: owner.trigger, input: ownerInput(owner) }];
		}
		case 'program': {
			return [{ type: 'focus', target: 'before-open', trigger: owner.trigger ?? owner.fallback, input: null }];
		}
		case 'area': {
			return [{ type: 'focus', target: 'before-open', trigger: null, input: owner.input }];
		}
	}
}

function focusCommand(
	owner: BrnPopoverOwner,
	focus: BrnCloseFocus,
	reason: BrnPopoverReason,
	context: BrnPopoverContext,
): BrnPopoverCommand[] {
	if (focus === null) {
		return [];
	}
	if (focus === 'final') {
		return finalFocus(owner, reason, context);
	}
	return [{ type: 'focus', target: focus, trigger: ownerTrigger(owner), input: ownerInput(owner) }];
}

export function closeFrom(
	state: OpenState,
	close: BrnCloseRequest,
	context: BrnPopoverContext,
	request: BrnPopoverChange | null,
): BrnPopoverStep {
	const commands: BrnPopoverCommand[] = [{ type: 'leave-tree' }, ...leaveModeCommands(state)];
	commands.push(...focusCommand(state.owner, close.focus, close.reason, context));
	return {
		state: {
			kind: 'closing',
			owner: state.owner,
			openRequested: null,
			reason: close.reason,
			cause: close.cause,
			exit: close.exit,
			closes: state.closes,
			allowed: close.allowed,
			pendingOpen: null,
		},
		commands,
		...brnAsked(request),
	};
}

export interface BrnCloseStay {
	readonly state: OpenState;
	readonly commands: readonly BrnPopoverCommand[];
}

interface BrnIssuedClose {
	readonly number: number;
	readonly asking: OpenState;
	readonly refused: BrnPopoverRefusal;
}

function issueClose(asking: OpenState, stay: BrnCloseStay): BrnIssuedClose {
	const number = asking.closes + 1;
	return {
		number,
		asking: { ...asking, closes: number },
		refused: { kind: 'step', state: { ...stay.state, closes: number }, commands: stay.commands },
	};
}

function allowedSoFar(state: OpenState): readonly number[] {
	return state.closeRequested === null ? [] : state.closeRequested.allowed;
}

function requestCloseFor(
	state: OpenState,
	asked: Omit<BrnCloseRequest, 'exit' | 'allowed'>,
	context: BrnPopoverContext,
	stay: BrnCloseStay,
): BrnPopoverStep {
	const issued = issueClose(state, stay);
	const close: BrnCloseRequest = {
		...asked,
		exit: state.closeRequested?.exit ?? 'unmount',
		allowed: [...allowedSoFar(state), issued.number],
	};
	const request: BrnPopoverChange = { open: false, reason: close.reason, trigger: ownerTrigger(state.owner) };
	if (context.controlled) {
		return { state: { ...issued.asking, closeRequested: close }, commands: [], request, refused: issued.refused };
	}
	return { ...closeFrom(issued.asking, close, context, request), request, refused: issued.refused };
}

function staying(state: OpenState): BrnCloseStay {
	return { state, commands: [] };
}

export function requestClose(
	state: OpenState,
	reason: BrnPopoverReason,
	focus: BrnCloseFocus,
	context: BrnPopoverContext,
): BrnPopoverStep {
	return requestCloseFor(state, { reason, focus, cause: 'dismissed' }, context, staying(state));
}

export function requestHoverClose(
	state: OpenState,
	reason: BrnHoverEndReason,
	context: BrnPopoverContext,
): BrnPopoverStep {
	return requestCloseFor(state, { reason, focus: null, cause: 'hover-ended' }, context, staying(state));
}

export function requestDismiss(
	state: OpenState,
	reason: BrnDismissal | 'trigger-press' | 'none',
	context: BrnPopoverContext,
): BrnPopoverStep {
	return requestDismissOr(state, reason, context, staying(state));
}

export function requestDismissOr(
	state: OpenState,
	reason: BrnDismissal | 'trigger-press' | 'none',
	context: BrnPopoverContext,
	stay: BrnCloseStay,
): BrnPopoverStep {
	return requestCloseFor(state, { reason, focus: null, cause: 'dismissed' }, context, stay);
}

export function moveOwner(
	state: OpenState,
	trigger: BrnTriggerId | null,
	request: BrnPopoverChange | null,
): BrnPopoverStep {
	const current = ownerTrigger(state.owner);
	if (trigger === current) return unchanged(state);
	return {
		state: { ...state, owner: programOwner(trigger, null), switchedFrom: current },
		commands: [{ type: 'start-positioning', anchor: trigger }],
		...brnAsked(request),
	};
}
