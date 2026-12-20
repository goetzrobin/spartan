import { brnHeldClosing, finishClose } from './brn-popover-close-exit';
import { brnLeavesPending, brnUnhighlightsPending } from './brn-popover-leave';
import type {
	BrnDismissReason,
	BrnPatienceAtOpen,
	BrnPendingOpen,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverOwner,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
	BrnTriggerTarget,
} from './brn-popover-model';
import { brnPropReopen, brnWithoutRequest, brnWithoutRequestFrom } from './brn-popover-owner';
import {
	brnAreaOwner,
	brnAsked,
	brnHoverOwner,
	brnHoverReason,
	brnPressOf,
	brnPressOwner,
	openState,
	openingCommands,
	opensAtOnce,
	ownerTrigger,
	programOwner,
	unchanged,
	type BrnStateEvent,
} from './brn-popover-steps';

type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;
type EnterEvent = Extract<BrnPopoverEvent, { type: 'hover-enter' }>;

function reopen(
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

function askToReopen(state: ClosingState, owner: BrnPopoverOwner, request: BrnPopoverChange): BrnPopoverStep {
	return { state: { ...state, openRequested: owner, pressed: null }, commands: [], ...brnAsked(request) };
}

function reopenRequested(state: ClosingState, owner: BrnPopoverOwner, context: BrnPopoverContext): BrnPopoverStep {
	const step = reopen(state, owner, context, null, 'impatient');
	if (state.pressed === null) return step;
	return { ...step, commands: [...step.commands, { type: 'remember-pressed', pressed: state.pressed }] };
}

function forgetPendingHover(state: ClosingState): BrnPopoverStep {
	if (state.pendingOpen === null) return unchanged(state);
	return {
		state: { ...state, pendingOpen: null },
		commands: [{ type: 'cancel-timer', timer: 'hover-open' }],
		request: null,
	};
}

function enterAfterDismiss(state: ClosingState, event: EnterEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.via) {
		case 'focus': {
			return unchanged(state);
		}
		case 'hover': {
			const pendingOpen: BrnPendingOpen = { trigger: event.trigger, via: 'hover', warm: event.warm };
			if (opensAtOnce(event)) return hoverOpen(state, pendingOpen, context);
			return {
				state: { ...state, pendingOpen },
				commands: [{ type: 'start-timer', timer: 'hover-open', ms: event.delay, trigger: event.trigger }],
				request: null,
			};
		}
	}
}

function hoverOpen(state: ClosingState, pending: BrnPendingOpen, context: BrnPopoverContext): BrnPopoverStep {
	const owner = brnHoverOwner(pending);
	const request: BrnPopoverChange = { open: true, reason: brnHoverReason(pending.via), trigger: pending.trigger };
	const cleared = { ...state, pendingOpen: null };
	return context.controlled
		? askToReopen(cleared, owner, request)
		: reopen(cleared, owner, context, request, 'impatient');
}

function enterWhileClosing(state: ClosingState, event: EnterEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (state.cause) {
		case 'hover-ended': {
			return hoverOpen(state, { trigger: event.trigger, via: event.via, warm: event.warm }, context);
		}
		case 'dismissed': {
			return enterAfterDismiss(state, event, context);
		}
	}
}

function hoverWhileClosing(
	state: ClosingState,
	event: Extract<BrnPopoverEvent, { type: 'hover-enter' | 'hover-move' | 'hover-leave' | 'timer-elapsed' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const timer = (trigger: BrnTriggerId, ms: number): BrnPopoverCommand => ({
		type: 'start-timer',
		timer: 'hover-open',
		ms,
		trigger,
	});
	switch (event.type) {
		case 'hover-enter': {
			if (context.disabledTriggers.has(event.trigger)) return unchanged(state);
			return enterWhileClosing(state, event, context);
		}
		case 'hover-move': {
			if (state.pendingOpen?.trigger !== event.trigger) return unchanged(state);
			return { state, commands: [timer(event.trigger, event.delay)], request: null };
		}
		case 'hover-leave': {
			return brnLeavesPending(state.pendingOpen, event.from) ? forgetPendingHover(state) : unchanged(state);
		}
		case 'timer-elapsed': {
			const pending = state.pendingOpen;
			if (event.timer !== 'hover-open' || pending === null) return unchanged(state);
			if (event.trigger !== pending.trigger) return unchanged(state);
			if (context.disabledTriggers.has(pending.trigger)) return unchanged({ ...state, pendingOpen: null });
			return hoverOpen(state, pending, context);
		}
	}
}

function dismissWhileClosing(
	state: ClosingState,
	reason: BrnDismissReason,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (reason) {
		case 'sibling-open': {
			const forgotten = forgetPendingHover(state);
			const finished = finishClose({ ...state, pendingOpen: null }, context, true);
			return { ...finished, commands: [...forgotten.commands, ...finished.commands] };
		}
		case 'disabled': {
			return forgetPendingHover(state);
		}
	}
}

function pressWhileClosing(
	state: ClosingState,
	press: Extract<BrnPopoverEvent, { type: 'trigger-press' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (brnPressOf(context, press.trigger)) {
		case 'ignored': {
			return unchanged(state);
		}
		case 'closes': {
			return forgetPendingHover(state);
		}
		case 'toggles': {
			const owner = brnPressOwner(press.trigger, press.input, press.action);
			const request: BrnPopoverChange = { open: true, reason: 'trigger-press', trigger: press.trigger };
			return context.controlled
				? askToReopen(state, owner, request)
				: reopen(state, owner, context, request, 'impatient');
		}
	}
}

function triggerIdWhileClosing(state: ClosingState, target: BrnTriggerTarget): BrnPopoverStep {
	switch (target.kind) {
		case 'none': {
			return unchanged({ ...state, owner: programOwner(null, null) });
		}
		case 'mounted': {
			return unchanged({ ...state, owner: programOwner(target.trigger, null) });
		}
		case 'unmounted': {
			return unchanged(state);
		}
	}
}

export function fromClosing(state: ClosingState, event: BrnStateEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'exit-finished': {
			return finishClose(state, context, false);
		}
		case 'program-unmount':
		case 'content-removed':
		case 'content-replaced': {
			return finishClose(state, context, true);
		}
		case 'hold': {
			return unchanged(brnHeldClosing(state, event.close));
		}
		case 'hover-cross':
		case 'hover-aim': {
			return unchanged(state);
		}
		case 'trigger-press': {
			return pressWhileClosing(state, event, context);
		}
		case 'area-press': {
			const owner = brnAreaOwner(event.input);
			const request: BrnPopoverChange = { open: true, reason: 'trigger-press', trigger: null };
			return context.controlled
				? askToReopen(state, owner, request)
				: reopen(state, owner, context, request, 'impatient');
		}
		case 'hover-leave':
		case 'hover-enter':
		case 'hover-move':
		case 'timer-elapsed': {
			return hoverWhileClosing(state, event, context);
		}
		case 'program-close': {
			return forgetPendingHover(brnWithoutRequest(state));
		}
		case 'parent-released':
		case 'parent-item-press': {
			return forgetPendingHover(state);
		}
		case 'trigger-unhighlighted':
		case 'sibling-hovered':
		case 'trigger-abandoned': {
			return brnUnhighlightsPending(state.pendingOpen, event.trigger) ? forgetPendingHover(state) : unchanged(state);
		}
		case 'trigger-removed':
		case 'trigger-disabled': {
			const forgotten = brnWithoutRequestFrom(state, event.trigger);
			return state.pendingOpen?.trigger === event.trigger ? forgetPendingHover(forgotten) : unchanged(forgotten);
		}
		case 'dismiss': {
			return dismissWhileClosing(state, event.reason, context);
		}
		case 'program-open': {
			const owner = programOwner(event.trigger, ownerTrigger(state.owner));
			const request: BrnPopoverChange = { open: true, reason: 'imperative-action', trigger: event.trigger };
			return context.controlled
				? askToReopen(state, owner, request)
				: reopen(state, owner, context, request, 'impatient');
		}
		case 'open-input': {
			if (!event.open) return unchanged(brnWithoutRequest(state));
			if (state.openRequested !== null) return reopenRequested(state, state.openRequested, context);
			const kept = brnPropReopen(state.by);
			if (kept !== null) return reopen(state, kept, context, null, 'held');
			return reopen(state, programOwner(context.triggerId, ownerTrigger(state.owner)), context, null, 'impatient');
		}
		case 'trigger-id-input': {
			return triggerIdWhileClosing(state, event.target);
		}
		case 'anchor-pressed': {
			return unchanged(state.openRequested === null ? state : { ...state, pressed: event.pressed });
		}
		case 'destroyed': {
			return {
				state: { kind: 'destroyed' },
				commands: [{ type: 'stop-positioning' }, { type: 'unmount-view' }],
				request: null,
			};
		}
		case 'outside-press':
		case 'escape-key':
		case 'close-press':
		case 'focus-out':
		case 'focus-guard':
		case 'scroll':
		case 'owner-gone':
		case 'origin-removed':
		case 'enter-started':
		case 'enter-finished':
		case 'close-parts-changed':
		case 'popup-press':
		case 'popup-opener-press':
		case 'item-press':
		case 'popup-tab':
		case 'press-released-outside':
		case 'press-released-inside':
		case 'portal-registered':
		case 'trigger-mounted':
		case 'created-open':
		case 'parts-settled':
		case 'parts-settled-entering':
		case 'keep-mounted-input': {
			return unchanged(state);
		}
	}
}
