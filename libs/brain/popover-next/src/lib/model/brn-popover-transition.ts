import { fromClosed } from './brn-popover-closed';
import { fromClosing } from './brn-popover-closing';
import { brnClosesOnScroll } from './brn-popover-derived';
import { hoverWhileOpen } from './brn-popover-hover';
import { brnFocusLeaveDismisses } from './brn-popover-leave';
import type {
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import {
	brnClosePartsChanged,
	brnOwnerGone,
	brnProgramMove,
	brnTeardown,
	brnTriggerDisabled,
	brnTriggerRemoved,
} from './brn-popover-moves';
import { pressOwnTrigger } from './brn-popover-press';
import { dismissWhileOpen, focusOutWhileOpen, releaseWhileOpen } from './brn-popover-release';
import { brnRecycleTrigger, brnRenameTrigger } from './brn-popover-rename';
import { brnSettled } from './brn-popover-settle';
import {
	anchorTrigger,
	brnAsked,
	brnPressOf,
	brnPressOwner,
	closeFrom,
	moveOwner,
	openState,
	ownerTrigger,
	pinCommands,
	pinned,
	programOwner,
	requestClose,
	requestDismiss,
	unchanged,
	type BrnStateEvent,
} from './brn-popover-steps';

export { brnPopoverEntering } from './brn-popover-derived';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export function initialBrnPopoverState(open: boolean, context: BrnPopoverContext): BrnPopoverState {
	if (!open) {
		return { kind: 'closed', openRequested: null, lastReason: null, lastTrigger: null, kept: false, pendingOpen: null };
	}
	return openState(programOwner(context.triggerId, null), false, context);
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
	const step = brnSettled(state, stepFor(state, event, context), context);
	if (step.request === null) return step;
	switch (step.refused.kind) {
		case 'unchanged': {
			return step;
		}
		case 'step': {
			return { ...step, refused: brnSettled(state, step.refused, context) };
		}
	}
}

function pressWhileOpen(
	state: OpenState,
	press: Extract<BrnPopoverEvent, { type: 'trigger-press' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const { trigger, input } = press;
	const current = ownerTrigger(state.owner);
	if (current === trigger) return pressOwnTrigger(state, context, input);
	const anchor = anchorTrigger(state.owner);
	if (anchor === trigger || anchor === null) {
		return requestClose(state, 'trigger-press', 'final', context);
	}
	const request: BrnPopoverChange = { open: true, reason: 'trigger-press', trigger };
	if (context.controlled) {
		return { state, commands: [], ...brnAsked(request) };
	}
	const owner = brnPressOwner(trigger, input);
	const reposition: BrnPopoverCommand = { type: 'start-positioning', anchor: trigger };
	const next: OpenState = { ...state, owner, switchedFrom: current, mode: pinned('trigger-press') };
	switch (state.mode.kind) {
		case 'hovering': {
			return {
				state: next,
				commands: [reposition, ...pinCommands(state.modality, owner, input)],
				...brnAsked(request),
			};
		}
		case 'pinned': {
			const pending: BrnPopoverCommand[] =
				state.mode.pendingOpen === null ? [] : [{ type: 'cancel-timer', timer: 'hover-open' }];
			return { state: next, commands: [reposition, ...pending], ...brnAsked(request) };
		}
	}
}

function pressByConfig(
	state: OpenState,
	press: Extract<BrnPopoverEvent, { type: 'trigger-press' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (brnPressOf(context, press.trigger)) {
		case 'ignored': {
			return unchanged(state);
		}
		case 'closes': {
			return requestDismiss(state, 'trigger-press', context);
		}
		case 'toggles': {
			return pressWhileOpen(state, press, context);
		}
	}
}

function focusStep(state: OpenState, target: 'popup-initial' | 'popup-first' | 'popup-last'): BrnPopoverStep {
	return { state, commands: [{ type: 'focus', target, trigger: null, input: 'keyboard' }], request: null };
}

type Guard = Extract<BrnPopoverEvent, { type: 'focus-guard' }>['guard'];

function triggerGuard(
	state: OpenState,
	guard: Extract<Guard, 'after-trigger' | 'before-trigger'>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (state.mode.kind) {
		case 'hovering': {
			return unchanged(state);
		}
		case 'pinned': {
			switch (guard) {
				case 'after-trigger': {
					return focusStep(state, 'popup-initial');
				}
				case 'before-trigger': {
					return requestClose(state, 'focus-out', 'before-trigger', context);
				}
			}
		}
	}
}

function popupGuard(
	state: OpenState,
	guard: Extract<Guard, 'before-popup' | 'after-popup'>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	switch (state.modality.focus) {
		case 'trapped': {
			return focusStep(state, guard === 'before-popup' ? 'popup-last' : 'popup-first');
		}
		case 'free': {
			switch (guard) {
				case 'before-popup': {
					const trigger = ownerTrigger(state.owner);
					return { state, commands: [{ type: 'focus', target: 'trigger', trigger, input: 'keyboard' }], request: null };
				}
				case 'after-popup': {
					return requestClose(state, 'focus-out', 'after-trigger', context);
				}
			}
		}
	}
}

function guardWhileOpen(state: OpenState, guard: Guard, context: BrnPopoverContext): BrnPopoverStep {
	switch (guard) {
		case 'after-trigger':
		case 'before-trigger': {
			return triggerGuard(state, guard, context);
		}
		case 'before-popup':
		case 'after-popup': {
			return popupGuard(state, guard, context);
		}
	}
}

function scrollWhileOpen(state: OpenState, context: BrnPopoverContext): BrnPopoverStep {
	return brnClosesOnScroll(context.scrollBehavior) ? requestClose(state, 'scroll', null, context) : unchanged(state);
}

function fromOpen(state: OpenState, event: BrnStateEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'trigger-press': {
			return pressByConfig(state, event, context);
		}
		case 'escape-key': {
			return context.closeOnEscape ? requestClose(state, 'escape-key', 'final', context) : unchanged(state);
		}
		case 'outside-press': {
			if (!context.closeOnOutsidePress) return unchanged(state);
			return requestClose(state, 'outside-press', event.onFocusable ? null : 'final', context);
		}
		case 'close-press': {
			return requestClose(state, 'close-press', 'final', context);
		}
		case 'focus-out': {
			return focusOutWhileOpen(state, context);
		}
		case 'focus-guard': {
			return guardWhileOpen(state, event.guard, context);
		}
		case 'scroll': {
			return scrollWhileOpen(state, context);
		}
		case 'program-close': {
			return requestClose(state, 'imperative-action', 'final', context);
		}
		case 'program-open': {
			return event.trigger === null ? unchanged(state) : brnProgramMove(state, event.trigger, context);
		}
		case 'content-removed': {
			return requestClose(state, 'none', 'final', context);
		}
		case 'open-input': {
			if (event.open) {
				return unchanged(state);
			}
			const requested = state.closeRequested ?? { reason: 'none', focus: 'final', cause: 'dismissed' };
			return closeFrom(state, requested, context, null);
		}
		case 'owner-gone': {
			return brnOwnerGone(state, event.trigger, context);
		}
		case 'trigger-removed': {
			return brnTriggerRemoved(state, event.trigger, context);
		}
		case 'trigger-disabled': {
			return brnTriggerDisabled(state, event.trigger, context);
		}
		case 'trigger-id-input': {
			return moveOwner(state, event.trigger, null);
		}
		case 'hover-leave': {
			return brnFocusLeaveDismisses(event, context)
				? dismissWhileOpen(state, 'trigger-focus', context)
				: hoverWhileOpen(state, event, context);
		}
		case 'hover-enter':
		case 'timer-elapsed':
		case 'popup-press': {
			return hoverWhileOpen(state, event, context);
		}
		case 'dismiss': {
			return dismissWhileOpen(state, event.reason, context);
		}
		case 'parent-released': {
			return releaseWhileOpen(state, event.timing, context);
		}
		case 'close-parts-changed': {
			return brnClosePartsChanged(state, context);
		}
		case 'enter-started': {
			return unchanged({ ...state, entering: false });
		}
		case 'enter-finished': {
			return { state, commands: [{ type: 'emit-change-complete', open: true }], request: null };
		}
		case 'destroyed': {
			return brnTeardown(state);
		}
		case 'hover-move':
		case 'hold':
		case 'exit-finished':
		case 'unmount': {
			return unchanged(state);
		}
	}
}
