import type {
	BrnInstantRule,
	BrnPinnedSince,
	BrnPopoverInput,
	BrnPopoverOwnerChange,
	BrnPopoverReason,
	BrnPopoverState,
	BrnScrollBehavior,
	BrnTriggerId,
} from './brn-popover-model';
import { anchorTrigger, ownerInput, ownerTrigger } from './brn-popover-steps';

export type BrnPopoverInstant = 'click' | 'dismiss' | 'focus' | 'trigger-change';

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

export function brnPopoverEntering(state: BrnPopoverState): boolean {
	return state.kind === 'open' && state.entering;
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

function closeInstant(reason: BrnPopoverReason | null): BrnPopoverInstant | null {
	switch (reason) {
		case 'escape-key':
		case 'imperative-action':
		case 'disabled':
		case 'sibling-opened':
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
		case 'scroll':
		case 'cancel-open':
		case 'item-press':
		case null: {
			return null;
		}
	}
}

function openInstant(input: BrnPopoverInput | null): BrnPopoverInstant | null {
	switch (input) {
		case 'focus': {
			return 'focus';
		}
		case 'keyboard': {
			return 'click';
		}
		case 'mouse':
		case 'touch':
		case 'pen':
		case 'hover':
		case null: {
			return null;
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

type BrnPopoverPresence =
	| { readonly kind: 'shown'; readonly trigger: BrnTriggerId }
	| { readonly kind: 'unowned-open' }
	| { readonly kind: 'closing' }
	| { readonly kind: 'closed' };

function presenceOf(state: BrnPopoverState): BrnPopoverPresence {
	switch (state.kind) {
		case 'open': {
			const trigger = state.owner.trigger;
			return trigger === null ? { kind: 'unowned-open' } : { kind: 'shown', trigger };
		}
		case 'closing': {
			return { kind: 'closing' };
		}
		case 'closed':
		case 'destroyed': {
			return { kind: 'closed' };
		}
	}
}

function shownTrigger(presence: BrnPopoverPresence): BrnTriggerId | null {
	switch (presence.kind) {
		case 'shown': {
			return presence.trigger;
		}
		case 'unowned-open':
		case 'closing':
		case 'closed': {
			return null;
		}
	}
}

export function brnPopoverOwnerChange(before: BrnPopoverState, after: BrnPopoverState): BrnPopoverOwnerChange | null {
	const from = presenceOf(before);
	const to = presenceOf(after);
	switch (to.kind) {
		case 'shown': {
			const previous = shownTrigger(from);
			return previous === to.trigger ? null : { kind: 'moved', from: previous, to: to.trigger };
		}
		case 'unowned-open':
		case 'closing':
		case 'closed': {
			return from.kind === to.kind ? null : { kind: to.kind };
		}
	}
}

export function brnPopoverInstant(state: BrnPopoverState): BrnPopoverInstant | null {
	switch (state.kind) {
		case 'open': {
			if (state.switchedFrom !== null) {
				return 'trigger-change';
			}
			return openInstant(ownerInput(state.owner));
		}
		case 'closing': {
			return closeInstant(state.reason);
		}
		case 'closed': {
			return closeInstant(state.lastReason);
		}
		case 'destroyed': {
			return null;
		}
	}
}

export function brnPopoverLabelledBy(state: BrnPopoverState, titleId: string | null): string | null {
	return titleId ?? brnPopoverActiveTrigger(state);
}

export function brnPopoverReason(state: BrnPopoverState): BrnPopoverReason | null {
	if (state.kind === 'closing') return state.reason;
	if (state.kind === 'closed') return state.lastReason;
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

export function brnPopoverInstantFor(state: BrnPopoverState, rule: BrnInstantRule): BrnPopoverInstant | null {
	const instant = brnPopoverInstant(state);
	switch (rule) {
		case 'press-popup': {
			return instant;
		}
		case 'hover-popup': {
			return instant === 'dismiss' || instant === 'focus' ? instant : null;
		}
	}
}
