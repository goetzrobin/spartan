import { fromClosing } from './brn-popover-closing';
import { brnFollowsHover, hoverWhileClosed, hoverWhileOpen, pressHoverOpen } from './brn-popover-hover';
import type {
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverOwner,
	BrnPopoverReason,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
} from './brn-popover-model';
import { brnRecycleTrigger, brnRenameTrigger } from './brn-popover-rename';
import {
	anchorTrigger,
	brnHoverReason,
	brnModalApplies,
	brnTrapsFocus,
	closeFrom,
	modalOff,
	modalOn,
	openState,
	openingCommands,
	ownerTrigger,
	programOwner,
	requestClose,
	unchanged,
} from './brn-popover-steps';

type ClosedState = Extract<BrnPopoverState, { kind: 'closed' }>;
type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export function initialBrnPopoverState(open: boolean, context: BrnPopoverContext): BrnPopoverState {
	if (!open) {
		return {
			kind: 'closed',
			openRequested: null,
			lastReason: null,
			lastTrigger: null,
			kept: false,
			hoverPending: null,
		};
	}
	return openState(programOwner(context.triggerId, null), false);
}

function stepFor(state: BrnPopoverState, event: BrnPopoverEvent, context: BrnPopoverContext): BrnPopoverStep {
	if (event.type === 'trigger-renamed') return brnRenameTrigger(state, event.from, event.to, context);
	if (event.type === 'trigger-recycled') return brnRecycleTrigger(state, event.trigger, event.kept, context);
	switch (state.kind) {
		case 'closed': {
			return fromClosed(state, event, context);
		}
		case 'open': {
			return fromOpen(state, event, context);
		}
		case 'closing': {
			return fromClosing(state, event, context);
		}
		case 'destroyed': {
			return unchanged(state);
		}
	}
}

export function nextBrnPopoverState(
	state: BrnPopoverState,
	event: BrnPopoverEvent,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const step = stepFor(state, event, context);
	if (!brnFollowsHover(state) || brnFollowsHover(step.state)) return step;
	const cancel: BrnPopoverCommand[] = [
		{ type: 'cancel-timer', timer: 'hover-close' },
		{ type: 'cancel-timer', timer: 'patient-click' },
	];
	return { ...step, commands: [...step.commands, ...cancel] };
}

function openFromClosed(
	state: ClosedState,
	owner: BrnPopoverOwner,
	context: BrnPopoverContext,
	request: BrnPopoverChange | null,
): BrnPopoverStep {
	return {
		state: openState(owner, true),
		commands: openingCommands(owner, state.kept ? 'show-view' : 'mount-view', context),
		request,
	};
}

function requestOpen(
	state: ClosedState,
	owner: BrnPopoverOwner,
	reason: BrnPopoverReason,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const request: BrnPopoverChange = { open: true, reason, trigger: ownerTrigger(owner) };
	if (context.controlled) {
		return { state: { ...state, openRequested: owner }, commands: [], request };
	}
	return openFromClosed(state, owner, context, request);
}

function withoutPendingHover(state: ClosedState, step: BrnPopoverStep): BrnPopoverStep {
	if (state.hoverPending === null) return step;
	const cleared = step.state.kind === 'closed' ? { ...step.state, hoverPending: null } : step.state;
	return { ...step, state: cleared, commands: [{ type: 'cancel-timer', timer: 'hover-open' }, ...step.commands] };
}

function fromClosed(state: ClosedState, event: BrnPopoverEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'trigger-press': {
			if (context.disabledTriggers.has(event.trigger)) {
				return unchanged(state);
			}
			const owner: BrnPopoverOwner = { kind: 'trigger', trigger: event.trigger, input: event.input };
			return withoutPendingHover(state, requestOpen(state, owner, 'trigger-press', context));
		}
		case 'program-close': {
			return withoutPendingHover(state, unchanged(state));
		}
		case 'program-open': {
			return requestOpen(state, programOwner(event.trigger, state.lastTrigger), 'imperative-action', context);
		}
		case 'open-input': {
			if (!event.open) {
				return unchanged(state);
			}
			const owner = state.openRequested ?? programOwner(context.triggerId, state.lastTrigger);
			return openFromClosed(state, owner, context, null);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: state.kept ? [{ type: 'unmount-view' }] : [], request: null };
		}
		case 'hover-enter':
		case 'hover-move':
		case 'hover-leave':
		case 'timer-elapsed':
		case 'popup-press': {
			return hoverWhileClosed(state, event, context, (cleared, owner) =>
				requestOpen(cleared, owner, brnHoverReason(owner), context),
			);
		}
		default: {
			return unchanged(state);
		}
	}
}

function teardown(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	const commands: BrnPopoverCommand[] = [{ type: 'leave-tree' }];
	if (brnModalApplies(state)) commands.push(...modalOff(context));
	commands.push({ type: 'stop-positioning' }, { type: 'unmount-view' });
	return { state: { kind: 'destroyed' }, commands, request: null };
}

function pressWhileOpen(
	state: OpenState,
	press: Extract<BrnPopoverEvent, { type: 'trigger-press' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const { trigger, input } = press;
	const current = ownerTrigger(state.owner);
	if (current === trigger && state.hover !== null) {
		return pressHoverOpen(state, context, input);
	}
	const anchor = anchorTrigger(state.owner);
	if (anchor === trigger || anchor === null) {
		return requestClose(state, 'trigger-press', 'final', context);
	}
	const request: BrnPopoverChange = { open: true, reason: 'trigger-press', trigger };
	if (context.controlled) {
		return { state, commands: [], request };
	}
	return {
		state: { ...state, owner: { kind: 'trigger', trigger, input }, switchedFrom: current },
		commands: [{ type: 'start-positioning', anchor: trigger }],
		request,
	};
}

function programMove(state: OpenState, trigger: BrnTriggerId, context: BrnPopoverContext): BrnPopoverStep {
	const current = ownerTrigger(state.owner);
	if (trigger === current) return unchanged(state);
	const request: BrnPopoverChange = { open: true, reason: 'imperative-action', trigger };
	if (context.controlled) return { state, commands: [], request };
	const owner = programOwner(trigger, current);
	const commands: BrnPopoverCommand[] = [{ type: 'start-positioning', anchor: trigger }];
	if (!brnModalApplies(state)) commands.push(...modalOn(context, owner, null));
	return { state: { ...state, owner, switchedFrom: current, hover: null, hoverPending: null }, commands, request };
}

function guardWhileOpen(
	state: OpenState,
	guard: Extract<BrnPopoverEvent, { type: 'focus-guard' }>['guard'],
	context: BrnPopoverContext,
): BrnPopoverStep {
	const trapped = brnTrapsFocus(context);
	if (brnFollowsHover(state) && (guard === 'after-trigger' || guard === 'before-trigger')) return unchanged(state);
	switch (guard) {
		case 'after-trigger': {
			return {
				state,
				commands: [{ type: 'focus', target: 'popup-initial', trigger: null, input: 'keyboard' }],
				request: null,
			};
		}
		case 'before-popup': {
			const target = trapped ? 'popup-last' : 'trigger';
			const trigger = trapped ? null : ownerTrigger(state.owner);
			return { state, commands: [{ type: 'focus', target, trigger, input: 'keyboard' }], request: null };
		}
		case 'after-popup': {
			if (!trapped) return requestClose(state, 'focus-out', 'after-trigger', context);
			return {
				state,
				commands: [{ type: 'focus', target: 'popup-first', trigger: null, input: 'keyboard' }],
				request: null,
			};
		}
		case 'before-trigger': {
			return requestClose(state, 'focus-out', 'before-trigger', context);
		}
	}
}

function fromOpen(state: OpenState, event: BrnPopoverEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'trigger-press': {
			return context.disabledTriggers.has(event.trigger) ? unchanged(state) : pressWhileOpen(state, event, context);
		}
		case 'escape-key': {
			return requestClose(state, 'escape-key', 'final', context);
		}
		case 'outside-press': {
			return requestClose(state, 'outside-press', event.onFocusable ? null : 'final', context);
		}
		case 'close-press': {
			return requestClose(state, 'close-press', 'final', context);
		}
		case 'focus-out': {
			return brnFollowsHover(state) ? unchanged(state) : requestClose(state, 'focus-out', null, context);
		}
		case 'focus-guard': {
			return guardWhileOpen(state, event.guard, context);
		}
		case 'scroll': {
			return context.scrollBehavior === 'close' ? requestClose(state, 'scroll', null, context) : unchanged(state);
		}
		case 'program-close': {
			return requestClose(state, 'imperative-action', 'final', context);
		}
		case 'program-open': {
			return event.trigger === null ? unchanged(state) : programMove(state, event.trigger, context);
		}
		case 'content-removed': {
			return requestClose(state, 'none', 'final', context);
		}
		case 'open-input': {
			if (event.open) {
				return unchanged(state);
			}
			const requested = state.closeRequested ?? { reason: 'none', focus: 'final' };
			return closeFrom(state, requested.reason, requested.focus, context, null);
		}
		case 'owner-gone': {
			if (anchorTrigger(state.owner) !== event.trigger) return unchanged(state);
			const orphan = { ...state, owner: programOwner(null, null, event.trigger) };
			return requestClose(orphan, 'none', null, context);
		}
		case 'trigger-removed': {
			if (ownerTrigger(state.owner) !== event.trigger) {
				return unchanged(state);
			}
			return unchanged({ ...state, owner: programOwner(null, null, event.trigger) });
		}
		case 'trigger-id-input': {
			const current = ownerTrigger(state.owner);
			if (event.trigger === current) {
				return unchanged(state);
			}
			return {
				state: { ...state, owner: programOwner(event.trigger, null), switchedFrom: current },
				commands: [{ type: 'start-positioning', anchor: event.trigger }],
				request: null,
			};
		}
		case 'hover-enter':
		case 'hover-move':
		case 'hover-leave':
		case 'timer-elapsed':
		case 'popup-press': {
			return hoverWhileOpen(state, event, context);
		}
		case 'close-parts-changed': {
			if (!brnModalApplies(state)) return unchanged(state);
			const command = brnTrapsFocus(context) ? 'make-outside-inert' : 'restore-outside';
			return { state, commands: [{ type: command }], request: null };
		}
		case 'enter-started': {
			return unchanged({ ...state, entering: false });
		}
		case 'enter-finished': {
			return { state, commands: [{ type: 'emit-change-complete', open: true }], request: null };
		}
		case 'destroyed': {
			return teardown(state, context);
		}
		default: {
			return unchanged(state);
		}
	}
}
