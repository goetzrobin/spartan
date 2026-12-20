import { brnHeldRequest, brnUnaskedClose } from './brn-popover-close-exit';
import { requestClose } from './brn-popover-close-request';
import { fromClosed } from './brn-popover-closed';
import { fromClosing } from './brn-popover-closing';
import { brnAimWhileOpen, brnCrossWhileOpen, brnUntracked, brnUntrackedByPointer } from './brn-popover-crossing';
import { brnEnterFinished, brnEnterStarted, brnEnteringWithParent } from './brn-popover-entering';
import { brnHoverEnded, hoverWhileOpen } from './brn-popover-hover';
import { brnAbandonedEnd, brnFocusLeaveDismisses } from './brn-popover-leave';
import type {
	BrnInputSource,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import {
	brnAnchorPressed,
	brnClosePartsChanged,
	brnContentReplaced,
	brnOriginRemoved,
	brnOutsidePressFocus,
	brnOwnerGone,
	brnProgramMove,
	brnTeardown,
	brnTriggerDisabled,
	brnTriggerIdInput,
	brnTriggerMounted,
	brnTriggerRemoved,
} from './brn-popover-moves';
import { brnNestedWhileOpen } from './brn-popover-nested';
import { anchorTrigger } from './brn-popover-owner';
import { brnWithOwnerChange } from './brn-popover-owner-change';
import { brnPageEventWhileOpen } from './brn-popover-page-events';
import { brnPlacementStep } from './brn-popover-placed-by';
import { brnPressWhileOpen } from './brn-popover-press';
import { brnParentReleaseReason, dismissWhileOpen, focusOutWhileOpen, releaseWhileOpen } from './brn-popover-release';
import { brnReleasedWhileOpen } from './brn-popover-release-gesture';
import { brnPayloadChanged, brnRecycleTrigger, brnRenameTrigger } from './brn-popover-rename';
import { brnSettled } from './brn-popover-settle';
import { closeFrom, ownerTrigger, unchanged, type BrnStateEvent } from './brn-popover-steps';

export { brnPopoverEntering } from './brn-popover-derived';
export { initialBrnPopoverState } from './brn-popover-initial';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

const TAB: BrnInputSource = { kind: 'tab' };

function stepFor(state: BrnPopoverState, event: BrnPopoverEvent, context: BrnPopoverContext): BrnPopoverStep {
	if (event.type === 'trigger-renamed') return brnRenameTrigger(state, event.from, event.to, context);
	if (event.type === 'trigger-recycled') return brnRecycleTrigger(state, event.trigger, event.kept, context);
	if (event.type === 'payload-changed') return brnPayloadChanged(state, event.trigger);
	if (event.type === 'behavior-placement-changed' || event.type === 'positioned') {
		return brnPlacementStep(state, event, context);
	}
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
	const settled = brnSettled(state, stepFor(state, event, context), context);
	const step = { ...settled, commands: brnWithOwnerChange(state, settled.state, event, settled.commands) };
	if (step.request === null) return step;
	switch (step.refused.kind) {
		case 'unchanged': {
			return step;
		}
		case 'step': {
			const refused = brnSettled(state, step.refused, context);
			return {
				...step,
				refused: { ...refused, commands: brnWithOwnerChange(state, refused.state, event, refused.commands) },
			};
		}
	}
}

function focusStep(state: OpenState, target: 'popup-initial' | 'popup-first' | 'popup-last'): BrnPopoverStep {
	return { state, commands: [{ type: 'focus', target, when: 'always', trigger: null, source: TAB }], request: null };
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
					return {
						state,
						commands: [{ type: 'focus', target: 'trigger', when: 'always', trigger, source: TAB }],
						request: null,
					};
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

function fromOpen(state: OpenState, event: BrnStateEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'trigger-press': {
			return brnPressWhileOpen(state, event, context);
		}
		case 'outside-press': {
			if (!context.closeOnOutsidePress || (event.target === 'added' && context.ignoresAdded)) return unchanged(state);
			return requestClose(state, 'outside-press', brnOutsidePressFocus(event.pressed), context);
		}
		case 'close-press': {
			return requestClose(state, event.reason, 'final', context);
		}
		case 'escape-key':
		case 'item-press':
		case 'popup-tab':
		case 'trigger-unhighlighted': {
			return brnNestedWhileOpen(state, event, context);
		}
		case 'trigger-abandoned': {
			if (anchorTrigger(state.owner) !== event.trigger) return unchanged(state);
			return brnHoverEnded(brnUntrackedByPointer(state, 'hover'), brnAbandonedEnd(event), context);
		}
		case 'parent-item-press': {
			return requestClose(state, 'item-press', null, context);
		}
		case 'anchor-pressed': {
			return brnAnchorPressed(state, event.pressed);
		}
		case 'press-released-outside':
		case 'press-released-inside': {
			return brnReleasedWhileOpen(state, event.type, context);
		}
		case 'focus-out': {
			return focusOutWhileOpen(state, context);
		}
		case 'focus-guard': {
			return guardWhileOpen(state, event.guard, context);
		}
		case 'scroll':
		case 'window-resize':
		case 'trigger-focus': {
			return brnPageEventWhileOpen(state, event, context);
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
		case 'content-replaced': {
			return brnContentReplaced(state);
		}
		case 'portal-registered': {
			return { state, commands: [{ type: 'mount-view' }], request: null };
		}
		case 'open-input': {
			if (event.open) return unchanged(state);
			const requested = state.closeRequested ?? brnUnaskedClose(state.owner);
			return closeFrom(state, requested, context, null);
		}
		case 'owner-gone': {
			return brnOwnerGone(state, event.trigger, context);
		}
		case 'origin-removed': {
			return brnOriginRemoved(state, context);
		}
		case 'trigger-removed': {
			return brnTriggerRemoved(state, event.trigger, context);
		}
		case 'trigger-disabled': {
			return brnTriggerDisabled(state, event.trigger, context);
		}
		case 'trigger-id-input': {
			return brnTriggerIdInput(state, event.target);
		}
		case 'trigger-mounted': {
			return brnTriggerMounted(state, event.trigger);
		}
		case 'hover-leave': {
			const untracked = brnUntrackedByPointer(state, event.via);
			return brnFocusLeaveDismisses(event, context)
				? dismissWhileOpen(untracked, 'trigger-focus', context)
				: hoverWhileOpen(untracked, event, context);
		}
		case 'hover-cross': {
			return brnCrossWhileOpen(state, event);
		}
		case 'hover-aim': {
			return brnAimWhileOpen(state, event);
		}
		case 'hover-enter': {
			return hoverWhileOpen(brnUntracked(state), event, context);
		}
		case 'timer-elapsed':
		case 'popup-press':
		case 'popup-opener-press': {
			return hoverWhileOpen(state, event, context);
		}
		case 'dismiss': {
			return dismissWhileOpen(state, event.reason, context);
		}
		case 'parent-released': {
			return releaseWhileOpen(state, event.timing, context, brnParentReleaseReason(event.release));
		}
		case 'close-parts-changed': {
			return brnClosePartsChanged(state, context);
		}
		case 'enter-started': {
			return unchanged({ ...state, entering: brnEnterStarted(state.entering) });
		}
		case 'enter-finished': {
			return {
				state: { ...state, entering: brnEnterFinished(state.entering) },
				commands: [{ type: 'emit-change-complete', open: true }],
				request: null,
			};
		}
		case 'parts-settled-entering': {
			return unchanged({ ...state, entering: brnEnteringWithParent(state.entering, event.instant) });
		}
		case 'destroyed': {
			return brnTeardown(state);
		}
		case 'hold': {
			return unchanged(brnHeldRequest(state, event.close));
		}
		case 'area-press':
		case 'created-open':
		case 'parts-settled':
		case 'keep-mounted-input':
		case 'behavior-keep-changed':
		case 'hover-move':
		case 'exit-finished':
		case 'program-unmount': {
			return unchanged(state);
		}
	}
}
