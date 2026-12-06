import type {
	BrnHoverVia,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverOwner,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
} from './brn-popover-model';
import {
	type BrnStateEvent,
	brnHoverOwner,
	brnHoverReason,
	brnPressOwner,
	finishClose,
	openState,
	openingCommands,
	opensAtOnce,
	ownerTrigger,
	programOwner,
	unchanged,
} from './brn-popover-steps';

type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;
type EnterEvent = Extract<BrnPopoverEvent, { type: 'hover-enter' }>;

function reopen(
	state: ClosingState,
	owner: BrnPopoverOwner,
	context: BrnPopoverContext,
	request: BrnPopoverChange | null,
): BrnPopoverStep {
	const anchor = ownerTrigger(owner);
	const commands: BrnPopoverCommand[] =
		anchor === ownerTrigger(state.owner) ? [] : [{ type: 'start-positioning', anchor }];
	const opened = openState(owner, false, context);
	commands.push(...openingCommands(opened, null));
	return { state: opened, commands, request };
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
			if (opensAtOnce(event, context)) return hoverOpen(state, event.trigger, 'hover', context);
			return {
				state: { ...state, pendingOpen: { trigger: event.trigger, via: 'hover' } },
				commands: [{ type: 'start-timer', timer: 'hover-open', ms: event.delay, trigger: event.trigger }],
				request: null,
			};
		}
	}
}

function hoverOpen(
	state: ClosingState,
	trigger: BrnTriggerId,
	via: BrnHoverVia,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const owner = brnHoverOwner(trigger, via);
	const request: BrnPopoverChange = { open: true, reason: brnHoverReason(via), trigger };
	const cleared = { ...state, pendingOpen: null };
	return context.controlled ? { state: cleared, commands: [], request } : reopen(cleared, owner, context, request);
}

function enterWhileClosing(state: ClosingState, event: EnterEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (state.cause) {
		case 'hover-ended': {
			return hoverOpen(state, event.trigger, event.via, context);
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
			return forgetPendingHover(state);
		}
		case 'timer-elapsed': {
			const pending = state.pendingOpen;
			if (event.timer !== 'hover-open' || pending === null) return unchanged(state);
			if (event.trigger !== pending.trigger) return unchanged(state);
			if (context.disabledTriggers.has(pending.trigger)) return unchanged({ ...state, pendingOpen: null });
			return hoverOpen(state, pending.trigger, pending.via, context);
		}
	}
}

export function fromClosing(state: ClosingState, event: BrnStateEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'exit-finished': {
			return finishClose(state, context, false);
		}
		case 'unmount': {
			return finishClose(state, context, true);
		}
		case 'hold': {
			return unchanged({ ...state, held: true });
		}
		case 'trigger-press': {
			if (context.disabledTriggers.has(event.trigger)) {
				return unchanged(state);
			}
			const owner = brnPressOwner(event.trigger, event.input);
			const request: BrnPopoverChange = { open: true, reason: 'trigger-press', trigger: event.trigger };
			return context.controlled ? { state, commands: [], request } : reopen(state, owner, context, request);
		}
		case 'hover-enter':
		case 'hover-move':
		case 'hover-leave':
		case 'timer-elapsed': {
			return hoverWhileClosing(state, event, context);
		}
		case 'program-close':
		case 'parent-released':
		case 'dismiss': {
			return forgetPendingHover(state);
		}
		case 'program-open': {
			const owner = programOwner(event.trigger, ownerTrigger(state.owner));
			const request: BrnPopoverChange = { open: true, reason: 'imperative-action', trigger: event.trigger };
			return context.controlled ? { state, commands: [], request } : reopen(state, owner, context, request);
		}
		case 'open-input': {
			return event.open
				? reopen(state, programOwner(context.triggerId, ownerTrigger(state.owner)), context, null)
				: unchanged(state);
		}
		case 'trigger-id-input': {
			return unchanged({ ...state, owner: programOwner(event.trigger, null) });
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
		case 'trigger-removed':
		case 'owner-gone':
		case 'enter-started':
		case 'enter-finished':
		case 'close-parts-changed':
		case 'popup-press':
		case 'content-removed': {
			return unchanged(state);
		}
	}
}
