import type {
	BrnCloseRequest,
	BrnDismissal,
	BrnFocusScope,
	BrnFocusTarget,
	BrnHoverEndReason,
	BrnInputSource,
	BrnPinnedSince,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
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
import { BRN_BY_REQUEST, brnLastTrigger, ownerSource, ownerTrigger, programOwner } from './brn-popover-owner';
import { brnLockCommands, brnScrollLock } from './brn-popover-scroll-lock';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;
export type PinnedMode = Extract<BrnPopoverMode, { kind: 'pinned' }>;

export type BrnStateEvent = Exclude<BrnPopoverEvent, { type: 'trigger-renamed' | 'trigger-recycled' }>;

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

export function openState(owner: BrnPopoverOwner, entering: boolean, context: BrnPopoverContext): OpenState {
	const mode = modeAtOpen(owner);
	return {
		kind: 'open',
		owner,
		closeRequested: null,
		entering,
		switchedFrom: null,
		modality: brnModality(context),
		mode,
	};
}

export function pinCommands(
	modality: BrnPopoverModality,
	owner: BrnPopoverOwner,
	source: BrnInputSource | null,
): BrnPopoverCommand[] {
	const commands: BrnPopoverCommand[] = brnLockCommands(modality.scrollLock, source);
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
			commands.push(...pinCommands(state.modality, owner, ownerSource(owner)));
			commands.push({
				type: 'focus',
				target: 'popup-initial',
				trigger: ownerTrigger(owner),
				source: ownerSource(owner),
			});
			return commands;
		}
	}
}

function finalFocus(owner: BrnPopoverOwner, reason: BrnPopoverReason, context: BrnPopoverContext): BrnPopoverCommand[] {
	if (context.finalFocus === 'none') return [];
	if (context.finalFocus === 'custom') return [{ type: 'focus-final', reason, trigger: ownerTrigger(owner) }];
	switch (owner.kind) {
		case 'trigger': {
			return [{ type: 'focus', target: 'trigger', trigger: owner.trigger, source: ownerSource(owner) }];
		}
		case 'program': {
			return [{ type: 'focus', target: 'before-open', trigger: owner.trigger ?? owner.fallback, source: null }];
		}
		case 'area': {
			return [{ type: 'focus', target: 'before-open', trigger: null, source: ownerSource(owner) }];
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
	return [{ type: 'focus', target: focus, trigger: ownerTrigger(owner), source: ownerSource(owner) }];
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
			by: close.by,
			held: false,
			pendingOpen: null,
		},
		commands,
		...brnAsked(request),
	};
}

export function requestCloseFor(state: OpenState, close: BrnCloseRequest, context: BrnPopoverContext): BrnPopoverStep {
	const request: BrnPopoverChange = { open: false, reason: close.reason, trigger: ownerTrigger(state.owner) };
	if (context.controlled) {
		return { state: { ...state, closeRequested: close }, commands: [], ...brnAsked(request) };
	}
	return closeFrom(state, close, context, request);
}

export function requestClose(
	state: OpenState,
	reason: Exclude<BrnPopoverReason, 'trigger-press'>,
	focus: BrnCloseFocus,
	context: BrnPopoverContext,
): BrnPopoverStep {
	return requestCloseFor(state, { reason, focus, cause: 'dismissed', by: BRN_BY_REQUEST }, context);
}

export function requestHoverClose(
	state: OpenState,
	reason: BrnHoverEndReason,
	context: BrnPopoverContext,
): BrnPopoverStep {
	return requestCloseFor(state, { reason, focus: null, cause: 'hover-ended', by: BRN_BY_REQUEST }, context);
}

export function requestDismiss(
	state: OpenState,
	reason: BrnDismissal | 'none',
	context: BrnPopoverContext,
): BrnPopoverStep {
	return requestCloseFor(state, { reason, focus: null, cause: 'dismissed', by: BRN_BY_REQUEST }, context);
}

export function finishClose(state: ClosingState, context: BrnPopoverContext, force: boolean): BrnPopoverStep {
	if (state.held && !force) {
		return unchanged(state);
	}
	const keep = context.keepMounted && !force;
	return {
		state: {
			kind: 'closed',
			openRequested: state.openRequested,
			lastReason: state.reason,
			lastBy: state.by,
			lastTrigger: brnLastTrigger(state.owner),
			kept: keep,
			pendingOpen: state.pendingOpen,
		},
		commands: [
			{ type: 'stop-positioning' },
			{ type: keep ? 'hide-view' : 'unmount-view' },
			{ type: 'emit-change-complete', open: false },
		],
		request: null,
	};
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
