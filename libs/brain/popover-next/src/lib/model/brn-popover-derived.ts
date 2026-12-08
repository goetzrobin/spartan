import type {
	BrnPinnedSince,
	BrnPopoverInput,
	BrnPopoverReason,
	BrnPopoverState,
	BrnScrollBehavior,
	BrnTriggerId,
} from './brn-popover-model';
import { anchorTrigger, ownerInput, ownerTrigger } from './brn-popover-steps';

export type BrnPopoverInstant = 'click' | 'dismiss' | 'focus' | 'trigger-change';

export interface BrnPopoverOwnerChange {
	readonly from: BrnTriggerId | null;
	readonly to: BrnTriggerId | null;
}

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

function shownTrigger(state: BrnPopoverState): BrnTriggerId | null {
	switch (state.kind) {
		case 'open': {
			return state.owner.trigger;
		}
		case 'closing':
		case 'closed':
		case 'destroyed': {
			return null;
		}
	}
}

export function brnPopoverOwnerChange(before: BrnPopoverState, after: BrnPopoverState): BrnPopoverOwnerChange | null {
	if (after.kind === 'destroyed') return null;
	const from = shownTrigger(before);
	const to = shownTrigger(after);
	return from === to ? null : { from, to };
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
