import { brnAreaPressedAgain, brnAreaReleaseArmed } from './brn-popover-area-release';
import { brnNestedClosed } from './brn-popover-away';
import { brnCloseAnswered, brnRequestReleased } from './brn-popover-close-answer';
import { brnHeldRequest } from './brn-popover-close-exit';
import { requestClose } from './brn-popover-close-request';
import { fromClosed } from './brn-popover-closed';
import { fromClosing } from './brn-popover-closing';
import { brnAimWhileOpen, brnCrossWhileOpen, brnHoverNestedWhileOpen } from './brn-popover-crossing';
import { brnEnterFinished, brnEnterStarted, brnEnteringWithParent } from './brn-popover-entering';
import { brnPopupFocusLost } from './brn-popover-focus-lost';
import { brnGuardWhileOpen } from './brn-popover-guard';
import { brnHoverEnded, hoverWhileOpen } from './brn-popover-hover';
import { brnAbandonedEnd, brnFocusLeaveDismisses, brnLeaveEnd } from './brn-popover-leave';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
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
import { brnRefusalSettled } from './brn-popover-refusal';
import { brnCloseTaken } from './brn-popover-refuses-close';
import { brnParentReleaseReason, dismissWhileOpen, focusOutWhileOpen, releaseWhileOpen } from './brn-popover-release';
import { brnReleasedWhileOpen } from './brn-popover-release-gesture';
import { brnPayloadChanged, brnRecycleTrigger, brnRenameTrigger } from './brn-popover-rename';
import { brnSuspensionWhileClosing, brnSuspensionWhileSuspended } from './brn-popover-resume';
import { brnSettled } from './brn-popover-settle';
import { unchanged, type BrnStateEvent } from './brn-popover-steps';
import { brnClosingRefuses, brnSuspendedWhileOpen, fromSuspended } from './brn-popover-suspended';
import { brnFocusBesideFinished } from './brn-popover-tab-out';
import { brnUntracked, brnUntrackedByPointer } from './brn-popover-tracking';

export { brnPopoverEntering } from './brn-popover-derived';
export { initialBrnPopoverState } from './brn-popover-initial';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

function stepFor(state: BrnPopoverState, event: BrnPopoverEvent, context: BrnPopoverContext): BrnPopoverStep {
	if (event.type === 'trigger-renamed') return brnRenameTrigger(state, event.from, event.to, context);
	if (event.type === 'trigger-recycled') return brnRecycleTrigger(state, event.trigger, event.kept, context);
	if (event.type === 'payload-changed') return brnPayloadChanged(state, event.trigger);
	if (event.type === 'popup-focus-lost') return brnPopupFocusLost(state, event.lastTabbable, context);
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
			if (event.type === 'suspended-input') return brnSuspensionWhileClosing(state, event, context);
			return brnClosingRefuses(state, event) ? unchanged(state) : fromClosing(state, event, context);
		}
		case 'suspended': {
			if (event.type === 'suspended-input') return brnSuspensionWhileSuspended(state, event, context);
			return fromSuspended(state, event, context);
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
	const settled = brnSettled(state, event, stepFor(state, event, context), context);
	const step = { ...settled, commands: brnWithOwnerChange(state, settled.state, event, settled.commands) };
	return brnCloseTaken(state, event, brnRefusalSettled(state, event, step, context), context);
}

function fromOpen(state: OpenState, event: BrnStateEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'trigger-press': {
			return brnPressWhileOpen(state, event, context);
		}
		case 'outside-press': {
			if (!context.closeOnOutsidePress || (event.target === 'added' && context.ignoresAdded)) return unchanged(state);
			return requestClose(state, 'outside-press', brnOutsidePressFocus(event), context);
		}
		case 'close-press': {
			return requestClose(state, event.reason, 'final', context);
		}
		case 'swipe-dismiss': {
			return requestClose(state, 'swipe', 'final', context);
		}
		case 'escape-key':
		case 'close-requested':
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
			return brnGuardWhileOpen(state, event.guard, context);
		}
		case 'focus-beside-finished': {
			return brnFocusBesideFinished(state);
		}
		case 'scroll':
		case 'window-resize':
		case 'trigger-focus': {
			return brnPageEventWhileOpen(state, event, context);
		}
		case 'program-close': {
			return requestClose(state, 'imperative-action', 'final', context);
		}
		case 'owner-close': {
			return requestClose(state, event.reason, 'final', context);
		}
		case 'owner-open': {
			return unchanged(state);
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
		case 'open-input':
		case 'open-input-initial': {
			return event.open ? unchanged(state) : brnCloseAnswered(state, 'closed', context);
		}
		case 'suspended-input': {
			return brnSuspendedWhileOpen(state, event, context);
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
				: brnHoverEnded(untracked, brnLeaveEnd(event), context);
		}
		case 'hover-cross': {
			return brnCrossWhileOpen(state, event);
		}
		case 'hover-nested': {
			return brnHoverNestedWhileOpen(state, event);
		}
		case 'nested-closed': {
			return brnNestedClosed(state, event);
		}
		case 'hover-aim': {
			return brnAimWhileOpen(state, event, context);
		}
		case 'hover-enter': {
			return hoverWhileOpen(brnUntracked(state), event, context);
		}
		case 'timer-elapsed': {
			const timer = event.timer;
			if (timer === 'area-release') return brnAreaReleaseArmed(state);
			return hoverWhileOpen(state, { ...event, timer }, context);
		}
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
		case 'program-unmount': {
			return unchanged(brnRequestReleased(state));
		}
		case 'hold': {
			return unchanged(brnHeldRequest(state, event.close));
		}
		case 'area-press': {
			return brnAreaPressedAgain(state, event.releaseDelay);
		}
		case 'swipe-open':
		case 'created-open':
		case 'parts-settled':
		case 'keep-mounted-input':
		case 'behavior-keep-changed':
		case 'hover-move':
		case 'exit-finished': {
			return unchanged(state);
		}
	}
}
