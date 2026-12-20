import { brnEnterPending, brnInheritedInstant } from './brn-popover-entering';
import type {
	BrnCloseBy,
	BrnHoverVia,
	BrnInstantRule,
	BrnPinnedSince,
	BrnPopoverChangeReason,
	BrnPopoverOwner,
	BrnPopoverState,
	BrnScrollBehavior,
	BrnTriggerGesture,
	BrnTriggerId,
} from './brn-popover-model';
import {
	brnKeyboardClick,
	brnPressCloseInstant,
	brnPressOpenInstant,
	type BrnPopoverInstant,
} from './brn-popover-press-instant';
import { anchorTrigger, ownerTrigger } from './brn-popover-steps';

export type { BrnPopoverInstant } from './brn-popover-press-instant';

type BrnShownInstantRule = Exclude<BrnInstantRule, 'none'>;

export type BrnTriggerStatus = 'inactive' | 'hovered' | 'pressed' | 'open';

/** The trigger the popup is anchored to while it is open or closing. */
export function brnPopoverAnchorTrigger(state: BrnPopoverState): BrnTriggerId | null {
	return state.kind === 'open' || state.kind === 'closing' ? anchorTrigger(state.owner) : null;
}

export function brnPopoverActiveTrigger(state: BrnPopoverState): BrnTriggerId | null {
	return state.kind === 'open' ? ownerTrigger(state.owner) : null;
}

export function brnPopoverTriggerStatus(state: BrnPopoverState, trigger: BrnTriggerId): BrnTriggerStatus {
	if (state.kind !== 'open' || ownerTrigger(state.owner) !== trigger) return 'inactive';
	switch (state.mode.kind) {
		case 'hovering': {
			return 'hovered';
		}
		case 'pinned': {
			return pinnedStatus(state.mode.since);
		}
	}
}

function pinnedStatus(since: BrnPinnedSince): BrnTriggerStatus {
	switch (since) {
		case 'trigger-press':
		case 'early-click': {
			return 'pressed';
		}
		case 'popup-press':
		case 'program': {
			return 'open';
		}
	}
}

export function brnPopoverFollowsHover(state: BrnPopoverState): boolean {
	return state.kind === 'open' && state.mode.kind === 'hovering';
}

export function brnPopoverPressOpened(state: BrnPopoverState): boolean {
	if (state.kind !== 'open') return false;
	switch (state.owner.kind) {
		case 'trigger': {
			return state.owner.gesture.kind === 'press';
		}
		case 'program':
		case 'area': {
			return false;
		}
	}
}

export function brnPopoverEntering(state: BrnPopoverState): boolean {
	return state.kind === 'open' && brnEnterPending(state.entering);
}

export function brnPopoverMounted(state: BrnPopoverState): boolean {
	switch (state.kind) {
		case 'open':
		case 'closing': {
			return true;
		}
		case 'closed': {
			return state.kept;
		}
		case 'destroyed': {
			return false;
		}
	}
}

function hoverPopupCloseInstant(reason: BrnPopoverChangeReason | null): BrnPopoverInstant | null {
	switch (reason) {
		case 'escape-key':
		case 'imperative-action':
		case 'disabled':
		case 'sibling-open':
		case 'none': {
			return 'dismiss';
		}
		case 'focus-out':
		case 'trigger-focus': {
			return 'focus';
		}
		case 'trigger-press':
		case 'trigger-hover':
		case 'outside-press':
		case 'close-press':
		case 'swipe':
		case 'scroll':
		case 'cancel-open':
		case 'item-press':
		case 'input-change':
		case 'input-press':
		case 'input-clear':
		case 'list-navigation':
		case null: {
			return null;
		}
	}
}

function focusOpen(via: BrnHoverVia): BrnPopoverInstant | null {
	switch (via) {
		case 'focus': {
			return 'focus';
		}
		case 'hover': {
			return null;
		}
	}
}

function pressGestureInstant(
	gesture: Extract<BrnTriggerGesture, { kind: 'press' }>,
	rule: BrnShownInstantRule,
): BrnPopoverInstant | null {
	switch (rule) {
		case 'press-popup':
		case 'menubar-popup': {
			return brnPressOpenInstant(gesture.input, gesture.action, rule);
		}
		case 'hover-popup': {
			return brnKeyboardClick(gesture.input);
		}
	}
}

function gestureInstant(gesture: BrnTriggerGesture, rule: BrnShownInstantRule): BrnPopoverInstant | null {
	switch (gesture.kind) {
		case 'press': {
			return pressGestureInstant(gesture, rule);
		}
		case 'hover': {
			switch (rule) {
				case 'press-popup': {
					return null;
				}
				case 'menubar-popup': {
					return 'group';
				}
				case 'hover-popup': {
					return focusOpen(gesture.via);
				}
			}
		}
	}
}

function openInstant(owner: BrnPopoverOwner, rule: BrnShownInstantRule): BrnPopoverInstant | null {
	switch (owner.kind) {
		case 'trigger': {
			return gestureInstant(owner.gesture, rule);
		}
		case 'program':
		case 'area': {
			return null;
		}
	}
}

function closeInstant(
	reason: BrnPopoverChangeReason,
	by: BrnCloseBy,
	rule: BrnShownInstantRule,
): BrnPopoverInstant | null {
	switch (rule) {
		case 'press-popup':
		case 'menubar-popup': {
			return brnPressCloseInstant(reason, by, rule);
		}
		case 'hover-popup': {
			return hoverPopupCloseInstant(reason);
		}
	}
}

export function brnPopoverPresent(state: BrnPopoverState): boolean {
	switch (state.kind) {
		case 'open':
		case 'closing': {
			return true;
		}
		case 'closed':
		case 'destroyed': {
			return false;
		}
	}
}

function ruleInstant(state: BrnPopoverState, rule: BrnShownInstantRule): BrnPopoverInstant | null {
	switch (state.kind) {
		case 'open': {
			const inherited = brnInheritedInstant(state.entering);
			if (inherited !== null) return inherited;
			if (state.switchedFrom !== null) {
				return 'trigger-change';
			}
			return openInstant(state.owner, rule);
		}
		case 'closing': {
			return closeInstant(state.reason, state.by, rule);
		}
		case 'closed': {
			if (state.lastClose === null) return null;
			return closeInstant(state.lastClose.reason, state.lastClose.by, rule);
		}
		case 'destroyed': {
			return null;
		}
	}
}

export function brnPopoverLabelledBy(state: BrnPopoverState, titleId: string | null): string | null {
	return titleId ?? brnPopoverActiveTrigger(state);
}

export function brnPopoverReason(state: BrnPopoverState): BrnPopoverChangeReason | null {
	if (state.kind === 'closing') return state.reason;
	if (state.kind === 'closed') return state.lastClose?.reason ?? null;
	return null;
}

export function brnClosesOnScroll(scrollBehavior: BrnScrollBehavior): boolean {
	switch (scrollBehavior) {
		case 'close': {
			return true;
		}
		case 'block':
		case 'reposition': {
			return false;
		}
	}
}

export function brnPopoverInstant(state: BrnPopoverState, rule: BrnInstantRule): BrnPopoverInstant | null {
	switch (rule) {
		case 'press-popup':
		case 'menubar-popup': {
			return ruleInstant(state, rule);
		}
		case 'hover-popup': {
			const instant = ruleInstant(state, rule);
			return instant === 'dismiss' || instant === 'focus' ? instant : null;
		}
		case 'none': {
			return null;
		}
	}
}

export type BrnPopoverPositionerInstant =
	{ readonly kind: 'engine' } | { readonly kind: 'override'; readonly instant: string | null };

export function brnPopoverPositionerInstant(choice: BrnPopoverPositionerInstant, engine: string | null): string | null {
	switch (choice.kind) {
		case 'engine': {
			return engine;
		}
		case 'override': {
			return choice.instant;
		}
	}
}

export function brnPopoverHoverOpenedBy(state: BrnPopoverState, trigger: BrnTriggerId | null): boolean {
	if (state.kind !== 'open' || trigger === null || state.owner.kind !== 'trigger') return false;
	const gesture = state.owner.gesture;
	return state.owner.trigger === trigger && gesture.kind === 'hover' && gesture.via === 'hover';
}
