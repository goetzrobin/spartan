import { brnKeepMountedWhileClosed } from './brn-popover-closed-keep';
import { brnEntersInitially } from './brn-popover-entering';
import { brnInheritingEntry } from './brn-popover-initial';
import { brnPropReopen } from './brn-popover-kept-owner';
import { brnLeavesPending, brnUnhighlightsPending } from './brn-popover-leave';
import type {
	BrnPatienceAtOpen,
	BrnPendingOpen,
	BrnPopoverChange,
	BrnPopoverChangeReason,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverOwner,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { brnSettledOwner, brnWithoutRequest, brnWithoutRequestFrom } from './brn-popover-owner';
import { brnRequestReleased } from './brn-popover-release-gesture';
import {
	brnAreaOwner,
	brnAsked,
	brnHoverOwner,
	brnHoverReason,
	brnPressOf,
	brnPressOwner,
	brnProgramRequest,
	brnSwipeOpens,
	openState,
	openingCommands,
	opensAtOnce,
	ownerTrigger,
	programOwner,
	unchanged,
	type BrnStateEvent,
} from './brn-popover-steps';
import { brnSuspendedWhileClosed } from './brn-popover-suspended';

type ClosedState = Extract<BrnPopoverState, { kind: 'closed' }>;
type HoverEvent = Extract<BrnPopoverEvent, { type: 'hover-enter' | 'hover-move' | 'hover-leave' | 'timer-elapsed' }>;

function openFromClosed(
	state: ClosedState,
	owner: BrnPopoverOwner,
	context: BrnPopoverContext,
	request: BrnPopoverChange | null,
	patience: BrnPatienceAtOpen,
	entering = true,
): BrnPopoverStep {
	const opened = openState(owner, entering, context, patience, state.closes);
	return {
		state: opened,
		commands: openingCommands(opened, state.kept ? 'show-view' : 'mount-view', context),
		...brnAsked(request),
	};
}

function openRequested(
	state: ClosedState,
	owner: BrnPopoverOwner,
	context: BrnPopoverContext,
	entering = true,
): BrnPopoverStep {
	const step = openFromClosed(state, owner, context, null, 'impatient', entering);
	if (state.pressed === null) return step;
	return { ...step, commands: [...step.commands, { type: 'remember-pressed', pressed: state.pressed }] };
}

function requestOpen(
	state: ClosedState,
	owner: BrnPopoverOwner,
	reason: BrnPopoverChangeReason,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const request: BrnPopoverChange = { open: true, reason, trigger: ownerTrigger(owner) };
	if (context.controlled) {
		return { state: { ...state, openRequested: owner, pressed: null }, commands: [], ...brnAsked(request) };
	}
	return openFromClosed(state, owner, context, request, 'impatient');
}

function withoutPendingHover(state: ClosedState, step: BrnPopoverStep): BrnPopoverStep {
	if (state.pendingOpen === null) return step;
	const cleared = step.state.kind === 'closed' ? { ...step.state, pendingOpen: null } : step.state;
	return { ...step, state: cleared, commands: [{ type: 'cancel-timer', timer: 'hover-open' }, ...step.commands] };
}

function forgetHover(state: ClosedState): BrnPopoverStep {
	return {
		state: { ...state, pendingOpen: null },
		commands: [{ type: 'cancel-timer', timer: 'hover-open' }],
		request: null,
	};
}

function openByHover(state: ClosedState, pending: BrnPendingOpen, context: BrnPopoverContext): BrnPopoverStep {
	const owner = brnHoverOwner(pending);
	return requestOpen({ ...state, pendingOpen: null }, owner, brnHoverReason(pending.via), context);
}

function hoverWhileClosed(state: ClosedState, event: HoverEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'hover-enter': {
			if (context.disabledTriggers.has(event.trigger)) return unchanged(state);
			const pendingOpen = { trigger: event.trigger, via: event.via, warm: event.warm };
			if (opensAtOnce(event)) return withoutPendingHover(state, openByHover(state, pendingOpen, context));
			const timer: BrnPopoverCommand = {
				type: 'start-timer',
				timer: 'hover-open',
				ms: event.delay,
				trigger: event.trigger,
			};
			return { state: { ...state, pendingOpen }, commands: [timer], request: null };
		}
		case 'hover-move': {
			if (state.pendingOpen?.trigger !== event.trigger) return unchanged(state);
			return {
				state,
				commands: [{ type: 'start-timer', timer: 'hover-open', ms: event.delay, trigger: event.trigger }],
				request: null,
			};
		}
		case 'hover-leave': {
			return brnLeavesPending(state.pendingOpen, event.from) ? forgetHover(state) : unchanged(state);
		}
		case 'timer-elapsed': {
			const pending = state.pendingOpen;
			if (event.timer !== 'hover-open' || pending === null) return unchanged(state);
			if (event.trigger !== pending.trigger) return unchanged(state);
			if (context.disabledTriggers.has(pending.trigger)) return unchanged({ ...state, pendingOpen: null });
			return openByHover(state, pending, context);
		}
	}
}

function pressWhileClosed(
	state: ClosedState,
	press: Extract<BrnPopoverEvent, { type: 'trigger-press' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (brnPressOf(context, press.trigger)) {
		case 'ignored': {
			return unchanged(state);
		}
		case 'closes': {
			return withoutPendingHover(state, unchanged(state));
		}
		case 'toggles': {
			const owner = brnPressOwner(press);
			return withoutPendingHover(state, requestOpen(state, owner, 'trigger-press', context));
		}
	}
}

function openInputWhileClosed(
	state: ClosedState,
	open: boolean,
	context: BrnPopoverContext,
	entering: boolean,
): BrnPopoverStep {
	if (!open) return unchanged(brnWithoutRequest(state));
	if (state.openRequested !== null) return openRequested(state, state.openRequested, context, entering);
	const kept = state.lastClose === null ? null : brnPropReopen(state.lastClose.by);
	if (kept !== null) return openFromClosed(state, kept, context, null, 'held', entering);
	const owner = programOwner(context.triggerId, state.lastTrigger);
	return openFromClosed(state, owner, context, null, 'impatient', entering);
}

export function fromClosed(state: ClosedState, event: BrnStateEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'trigger-press': {
			return pressWhileClosed(state, event, context);
		}
		case 'area-press': {
			return withoutPendingHover(state, requestOpen(state, brnAreaOwner(event), 'trigger-press', context));
		}
		case 'swipe-open': {
			if (!brnSwipeOpens(context, event.trigger)) return unchanged(state);
			const owner = brnPressOwner({ ...event, action: 'activate', release: 'consumed' });
			return withoutPendingHover(state, requestOpen(state, owner, 'swipe', context));
		}
		case 'program-close':
		case 'owner-close': {
			return withoutPendingHover(state, unchanged(brnWithoutRequest(state)));
		}
		case 'dismiss': {
			return withoutPendingHover(state, unchanged(state));
		}
		case 'hover-cross':
		case 'hover-nested':
		case 'nested-closed':
		case 'hover-aim': {
			return unchanged(state);
		}
		case 'parent-released':
		case 'parent-item-press': {
			return forgetHover(state);
		}
		case 'trigger-unhighlighted':
		case 'trigger-abandoned': {
			return brnUnhighlightsPending(state.pendingOpen, event.trigger) ? forgetHover(state) : unchanged(state);
		}
		case 'trigger-removed':
		case 'trigger-disabled': {
			const forgotten = brnWithoutRequestFrom(state, event.trigger);
			return state.pendingOpen?.trigger === event.trigger ? forgetHover(forgotten) : unchanged(forgotten);
		}
		case 'press-released-outside':
		case 'press-released-inside': {
			return unchanged(brnRequestReleased(state));
		}
		case 'anchor-pressed': {
			return unchanged(state.openRequested === null ? state : { ...state, pressed: event.pressed });
		}
		case 'program-open':
		case 'owner-open': {
			const asked = brnProgramRequest(event);
			const owner = programOwner(asked.trigger, state.lastTrigger);
			return withoutPendingHover(state, requestOpen(state, owner, asked.reason, context));
		}
		case 'open-input': {
			return openInputWhileClosed(state, event.open, context, true);
		}
		case 'open-input-initial': {
			return openInputWhileClosed(state, event.open, context, brnEntersInitially(event.entry));
		}
		case 'suspended-input': {
			return brnSuspendedWhileClosed(state, event.suspended);
		}
		case 'created-open': {
			if (context.controlled) return unchanged(state);
			return unchanged({ ...state, openRequested: programOwner(null, null), pressed: null });
		}
		case 'keep-mounted-input': {
			return brnKeepMountedWhileClosed(state, event.keep || context.behaviorKeepsMounted);
		}
		case 'behavior-keep-changed': {
			return brnKeepMountedWhileClosed(state, event.keep || context.keepMounted);
		}
		case 'parts-settled':
		case 'parts-settled-entering': {
			if (context.controlled || state.openRequested === null) return unchanged(state);
			const owner = brnSettledOwner(state.openRequested, event.trigger);
			if (event.type === 'parts-settled') return openRequested(state, owner, context, false);
			return brnInheritingEntry(openRequested(state, owner, context, true), event.instant);
		}
		case 'content-removed':
		case 'content-replaced': {
			if (!state.kept) return unchanged(state);
			return { state: { ...state, kept: false }, commands: [{ type: 'unmount-view' }], request: null };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: state.kept ? [{ type: 'unmount-view' }] : [], request: null };
		}
		case 'hover-leave':
		case 'hover-enter':
		case 'hover-move':
		case 'timer-elapsed': {
			return hoverWhileClosed(state, event, context);
		}
		case 'outside-press':
		case 'escape-key':
		case 'close-requested':
		case 'close-press':
		case 'swipe-dismiss':
		case 'focus-out':
		case 'focus-guard':
		case 'focus-beside-finished':
		case 'scroll':
		case 'window-resize':
		case 'trigger-focus':
		case 'owner-gone':
		case 'origin-removed':
		case 'portal-registered':
		case 'trigger-mounted':
		case 'trigger-id-input':
		case 'hold':
		case 'enter-started':
		case 'enter-finished':
		case 'exit-finished':
		case 'close-parts-changed':
		case 'popup-press':
		case 'popup-opener-press':
		case 'item-press':
		case 'popup-tab':
		case 'program-unmount': {
			return unchanged(state);
		}
	}
}
