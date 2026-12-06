import type {
	BrnFocusTarget,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverInput,
	BrnPopoverOwner,
	BrnPopoverReason,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
} from './brn-popover-model';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;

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

export function openState(owner: BrnPopoverOwner, entering: boolean): OpenState {
	const hover = brnHovering(owner) ? 'impatient' : null;
	return { kind: 'open', owner, closeRequested: null, entering, switchedFrom: null, hover, hoverPending: null };
}

export function brnHovering(owner: BrnPopoverOwner): owner is Extract<BrnPopoverOwner, { kind: 'trigger' }> {
	return owner.kind === 'trigger' && (owner.input === 'hover' || owner.input === 'focus');
}

export function brnHoverOwner(trigger: BrnTriggerId, focus: boolean | undefined): BrnPopoverOwner {
	return { kind: 'trigger', trigger, input: focus === true ? 'focus' : 'hover' };
}

export function brnHoverReason(owner: BrnPopoverOwner): 'trigger-hover' | 'trigger-focus' {
	return ownerInput(owner) === 'focus' ? 'trigger-focus' : 'trigger-hover';
}

export function brnPendHover<State extends { hoverPending: BrnTriggerId | null; pendingFocus?: boolean }>(
	state: State,
	trigger: BrnTriggerId,
	focus: boolean | undefined,
): State {
	const next = { ...state, hoverPending: trigger };
	if (focus === true) next.pendingFocus = true;
	else delete next.pendingFocus;
	return next;
}

export function brnTrapsFocus(context: BrnPopoverContext): boolean {
	return context.modal === 'trap-focus' || (context.modal === true && context.closePart);
}

export function brnModalApplies(state: BrnPopoverState): boolean {
	return state.kind === 'open' && (state.hover === null || state.hover === 'stuck' || state.hover === 'held');
}

export function modalOn(
	context: BrnPopoverContext,
	owner: BrnPopoverOwner,
	input: BrnPopoverInput | null,
): BrnPopoverCommand[] {
	const commands: BrnPopoverCommand[] = [];
	if (context.modal === true) {
		commands.push({ type: 'lock-scroll', input }, { type: 'show-backdrop', cutout: ownerTrigger(owner) });
	}
	if (brnTrapsFocus(context)) commands.push({ type: 'make-outside-inert' });
	return commands;
}

export function modalOff(context: BrnPopoverContext): BrnPopoverCommand[] {
	const commands: BrnPopoverCommand[] = [];
	if (context.modal === true) commands.push({ type: 'unlock-scroll' }, { type: 'hide-backdrop' });
	if (brnTrapsFocus(context)) commands.push({ type: 'restore-outside' });
	return commands;
}

export function openingCommands(
	owner: BrnPopoverOwner,
	view: 'mount-view' | 'show-view' | null,
	context: BrnPopoverContext,
): BrnPopoverCommand[] {
	const commands: BrnPopoverCommand[] = [];
	if (view) {
		commands.push({ type: view }, { type: 'start-positioning', anchor: ownerTrigger(owner) });
	}
	commands.push({ type: 'enter-tree' });
	if (brnHovering(owner)) {
		commands.push({ type: 'start-timer', timer: 'patient-click', ms: BRN_PATIENT_CLICK_MS, trigger: null });
	} else {
		commands.push(...modalOn(context, owner, ownerInput(owner)));
		commands.push({ type: 'focus', target: 'popup-initial', trigger: ownerTrigger(owner), input: ownerInput(owner) });
	}
	return commands;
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
	const commands: BrnPopoverCommand[] = [{ type: 'leave-tree' }];
	if (brnModalApplies(state)) commands.push(...modalOff(context));
	commands.push(...focusCommand(state.owner, focus, reason, context));
	return { state: { kind: 'closing', owner: state.owner, reason, held: false, hoverPending: null }, commands, request };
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
			hoverPending: state.hoverPending,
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
