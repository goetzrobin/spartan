import type {
	BrnFocusScope,
	BrnFocusTarget,
	BrnPendingOpen,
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
	BrnPopoverState,
	BrnPopoverStep,
	BrnScrollLock,
	BrnTriggerId,
} from './brn-popover-model';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;
export type PinnedMode = Extract<BrnPopoverMode, { kind: 'pinned' }>;

export type BrnStateEvent = Exclude<BrnPopoverEvent, { type: 'trigger-renamed' | 'trigger-recycled' }>;

export type BrnCloseFocus = BrnFocusTarget | 'final' | null;

export const BRN_PATIENT_CLICK_MS = 500;

export function unchanged(state: BrnPopoverState): BrnPopoverStep {
	return { state, commands: [], request: null };
}

export function ownerTrigger(owner: BrnPopoverOwner): BrnTriggerId | null {
	return owner.trigger;
}

export function ownerInput(owner: BrnPopoverOwner): BrnPopoverInput | null {
	return owner.kind === 'trigger' ? owner.input : null;
}

export function brnHoverVia(focus: boolean | undefined): BrnPendingOpen['via'] {
	return focus === true ? 'focus' : 'hover';
}

export function brnHovering(owner: BrnPopoverOwner): owner is Extract<BrnPopoverOwner, { kind: 'trigger' }> {
	return owner.kind === 'trigger' && (owner.input === 'hover' || owner.input === 'focus');
}

export function brnHoverOwner(trigger: BrnTriggerId, via: BrnPendingOpen['via']): BrnPopoverOwner {
	return { kind: 'trigger', trigger, input: via };
}

export function brnHoverReason(owner: BrnPopoverOwner): 'trigger-hover' | 'trigger-focus' {
	return ownerInput(owner) === 'focus' ? 'trigger-focus' : 'trigger-hover';
}

function focusScope(context: BrnPopoverContext): BrnFocusScope {
	if (context.modal === 'trap-focus') return 'trapped';
	if (!context.modal) return 'free';
	return context.closePart ? 'trapped' : 'free';
}

function scrollLock(context: BrnPopoverContext): BrnScrollLock {
	switch (context.scrollBehavior) {
		case 'block': {
			return 'immediate';
		}
		case 'reposition':
		case 'close': {
			return context.modal === true ? 'cover-on-touch' : 'none';
		}
	}
}

export function brnModality(context: BrnPopoverContext): BrnPopoverModality {
	return { focus: focusScope(context), blocksPage: context.modal === true, scrollLock: scrollLock(context) };
}

function lockCommands(scroll: BrnScrollLock, input: BrnPopoverInput | null): BrnPopoverCommand[] {
	switch (scroll) {
		case 'none': {
			return [];
		}
		case 'immediate': {
			return [{ type: 'lock-scroll', when: 'immediate' }];
		}
		case 'cover-on-touch': {
			return [{ type: 'lock-scroll', when: input === 'touch' ? 'when-covering' : 'immediate' }];
		}
	}
}

export function pinned(since: BrnPinnedSince): PinnedMode {
	return { kind: 'pinned', since, pendingOpen: null };
}

function pinnedAtOpen(owner: BrnPopoverOwner): PinnedMode {
	switch (owner.kind) {
		case 'trigger': {
			return pinned('trigger-press');
		}
		case 'program': {
			return pinned('program');
		}
	}
}

export function openState(owner: BrnPopoverOwner, entering: boolean, context: BrnPopoverContext): OpenState {
	const mode: BrnPopoverMode = brnHovering(owner) ? { kind: 'hovering', phase: 'impatient' } : pinnedAtOpen(owner);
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
	input: BrnPopoverInput | null,
): BrnPopoverCommand[] {
	const commands: BrnPopoverCommand[] = lockCommands(modality.scrollLock, input);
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
	if (owner.kind === 'trigger') {
		return [{ type: 'focus', target: 'trigger', trigger: owner.trigger, input: owner.input }];
	}
	return [{ type: 'focus', target: 'before-open', trigger: owner.trigger ?? owner.fallback, input: null }];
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
	reason: BrnPopoverReason,
	focus: BrnCloseFocus,
	context: BrnPopoverContext,
	request: BrnPopoverChange | null,
): BrnPopoverStep {
	const commands: BrnPopoverCommand[] = [{ type: 'leave-tree' }, ...leaveModeCommands(state)];
	commands.push(...focusCommand(state.owner, focus, reason, context));
	return {
		state: { kind: 'closing', owner: state.owner, reason, held: false, pendingOpen: null },
		commands,
		request,
	};
}

export function requestClose(
	state: OpenState,
	reason: BrnPopoverReason,
	focus: BrnCloseFocus,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const request: BrnPopoverChange = { open: false, reason, trigger: ownerTrigger(state.owner) };
	if (context.controlled) {
		return { state: { ...state, closeRequested: { reason, focus } }, commands: [], request };
	}
	return closeFrom(state, reason, focus, context, request);
}

export function finishClose(state: ClosingState, context: BrnPopoverContext, force: boolean): BrnPopoverStep {
	if (state.held && !force) {
		return unchanged(state);
	}
	const keep = context.keepMounted && !force;
	return {
		state: {
			kind: 'closed',
			openRequested: null,
			lastReason: state.reason,
			lastTrigger: ownerTrigger(state.owner) ?? (state.owner.kind === 'program' ? state.owner.fallback : null),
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
		request,
	};
}

export function programOwner(
	trigger: BrnTriggerId | null,
	fallback: BrnTriggerId | null,
	removed: BrnTriggerId | null = null,
): BrnPopoverOwner {
	return { kind: 'program', trigger, fallback, removed };
}

/** The trigger the popup is anchored to: the owner, or the owner that was removed. */
export function anchorTrigger(owner: BrnPopoverOwner): BrnTriggerId | null {
	return owner.trigger ?? (owner.kind === 'program' ? owner.removed : null);
}
