import type { BrnPopoverReason, BrnPopoverState, BrnTriggerId } from './brn-popover-model';
import { anchorTrigger, ownerTrigger } from './brn-popover-steps';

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
	if (brnPopoverActiveTrigger(state) !== trigger || state.kind !== 'open') return 'inactive';
	if (state.hover === 'stuck') return 'pressed';
	if (state.hover === 'held') return 'open';
	if (state.hover !== null) return 'hovered';
	return state.owner.kind === 'trigger' ? 'pressed' : 'open';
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
		case 'none': {
			return 'dismiss';
		}
		case 'focus-out':
		case 'trigger-focus': {
			return 'focus';
		}
		default: {
			return null;
		}
	}
}

export function brnPopoverInstant(state: BrnPopoverState): BrnPopoverInstant | null {
	switch (state.kind) {
		case 'open': {
			if (state.switchedFrom !== null) {
				return 'trigger-change';
			}
			if (state.owner.kind !== 'trigger') return null;
			if (state.owner.input === 'focus') return 'focus';
			return state.owner.input === 'keyboard' ? 'click' : null;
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
