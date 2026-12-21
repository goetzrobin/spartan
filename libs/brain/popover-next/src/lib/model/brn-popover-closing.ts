import { brnForgetPendingHover, brnHeldClosing, finishClose } from './brn-popover-close-exit';
import { brnLeavesPending, brnUnhighlightsPending } from './brn-popover-leave';
import type {
	BrnDismissReason,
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
import { brnProgramRequest, brnPropReopen, brnWithoutRequest, brnWithoutRequestFrom } from './brn-popover-owner';
import { brnAskToReopen, brnReopen } from './brn-popover-reopen';
import {
	brnAreaOwner,
	brnHoverOwner,
	brnHoverReason,
	brnPressOf,
	brnPressOwner,
	brnSwipeOpens,
	opensAtOnce,
	ownerTrigger,
	programOwner,
	unchanged,
	type BrnStateEvent,
} from './brn-popover-steps';
import { brnCloseInputAnswered, brnSuspendedWhileClosing } from './brn-popover-suspended';

type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;
type EnterEvent = Extract<BrnPopoverEvent, { type: 'hover-enter' }>;

function reopenRequested(state: ClosingState, owner: BrnPopoverOwner, context: BrnPopoverContext): BrnPopoverStep {
	const step = brnReopen(state, owner, context, null, 'impatient');
	if (state.pressed === null) return step;
	return { ...step, commands: [...step.commands, { type: 'remember-pressed', pressed: state.pressed }] };
}

function openedByInput(state: ClosingState, context: BrnPopoverContext): BrnPopoverStep {
	if (state.openRequested !== null) return reopenRequested(state, state.openRequested, context);
	const kept = brnPropReopen(state.by);
	if (kept !== null) return brnReopen(state, kept, context, null, 'held');
	return brnReopen(state, programOwner(context.triggerId, ownerTrigger(state.owner)), context, null, 'impatient');
}

function reopenByInput(state: ClosingState, context: BrnPopoverContext): BrnPopoverStep {
	const step = openedByInput(state, context);
	return { ...step, commands: [{ type: 'withdraw-report' }, ...step.commands] };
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
		? brnAskToReopen(cleared, owner, request)
		: brnReopen(cleared, owner, context, request, 'impatient');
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
			return brnLeavesPending(state.pendingOpen, event.from) ? brnForgetPendingHover(state) : unchanged(state);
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
			const forgotten = brnForgetPendingHover(state);
			const finished = finishClose({ ...state, pendingOpen: null }, context, true);
			return { ...finished, commands: [...forgotten.commands, ...finished.commands] };
		}
		case 'disabled': {
			return brnForgetPendingHover(state);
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
			return brnForgetPendingHover(state);
		}
		case 'toggles': {
			const owner = brnPressOwner(press.trigger, press.input, press.action);
			const request: BrnPopoverChange = { open: true, reason: 'trigger-press', trigger: press.trigger };
			return context.controlled
				? brnAskToReopen(state, owner, request)
				: brnReopen(state, owner, context, request, 'impatient');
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
		case 'swipe-open': {
			if (!brnSwipeOpens(context, event.trigger)) return unchanged(state);
			const owner = brnPressOwner(event.trigger, event.input, 'activate');
			const request: BrnPopoverChange = { open: true, reason: 'swipe', trigger: event.trigger };
			return context.controlled
				? brnAskToReopen(state, owner, request)
				: brnReopen(state, owner, context, request, 'impatient');
		}
		case 'area-press': {
			const owner = brnAreaOwner(event);
			const request: BrnPopoverChange = { open: true, reason: 'trigger-press', trigger: null };
			return context.controlled
				? brnAskToReopen(state, owner, request)
				: brnReopen(state, owner, context, request, 'impatient');
		}
		case 'hover-leave':
		case 'hover-enter':
		case 'hover-move':
		case 'timer-elapsed': {
			return hoverWhileClosing(state, event, context);
		}
		case 'program-close':
		case 'owner-close': {
			return brnForgetPendingHover(brnWithoutRequest(state));
		}
		case 'parent-released':
		case 'parent-item-press': {
			return brnForgetPendingHover(state);
		}
		case 'trigger-unhighlighted':
		case 'trigger-abandoned': {
			return brnUnhighlightsPending(state.pendingOpen, event.trigger) ? brnForgetPendingHover(state) : unchanged(state);
		}
		case 'trigger-removed':
		case 'trigger-disabled': {
			const forgotten = brnWithoutRequestFrom(state, event.trigger);
			return state.pendingOpen?.trigger === event.trigger ? brnForgetPendingHover(forgotten) : unchanged(forgotten);
		}
		case 'dismiss': {
			return dismissWhileClosing(state, event.reason, context);
		}
		case 'program-open':
		case 'owner-open': {
			const asked = brnProgramRequest(event);
			const owner = programOwner(asked.trigger, ownerTrigger(state.owner));
			const request: BrnPopoverChange = { open: true, reason: asked.reason, trigger: asked.trigger };
			return context.controlled
				? brnAskToReopen(state, owner, request)
				: brnReopen(state, owner, context, request, 'impatient');
		}
		case 'open-input':
		case 'open-input-initial': {
			return event.open ? reopenByInput(state, context) : unchanged(brnCloseInputAnswered(state));
		}
		case 'suspended-input': {
			return brnSuspendedWhileClosing(state, event.suspended);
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
		case 'close-requested':
		case 'close-press':
		case 'swipe-dismiss':
		case 'focus-out':
		case 'focus-guard':
		case 'scroll':
		case 'window-resize':
		case 'trigger-focus':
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
		case 'keep-mounted-input':
		case 'behavior-keep-changed': {
			return unchanged(state);
		}
	}
}
