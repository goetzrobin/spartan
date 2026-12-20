import type {
	BrnPopoverChangeDetails,
	BrnPopoverChangeReason,
	BrnPopoverState,
	BrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import type { BrnTooltipOpenedVia } from './model/brn-tooltip-cursor-model';

export type BrnTooltipChangeReason = BrnPopoverChangeReason;
export type BrnTooltipInstant = 'delay' | 'focus' | 'dismiss';
export type BrnTooltipChangeDetails = BrnPopoverChangeDetails;

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;

export function brnTooltipOpenedVia(state: BrnPopoverState): BrnTooltipOpenedVia | null {
	if (state.kind !== 'open') return null;
	const owner = state.owner;
	switch (owner.kind) {
		case 'trigger': {
			return owner.gesture.kind === 'hover' && owner.gesture.via === 'focus' ? 'focus' : 'pointer';
		}
		case 'program':
		case 'area': {
			return 'program';
		}
	}
}

export function brnTooltipTriggerRemoved(state: BrnPopoverState, listed: (trigger: BrnTriggerId) => boolean): boolean {
	if (state.kind !== 'closing') return false;
	const owner = state.owner;
	switch (owner.kind) {
		case 'trigger': {
			return !listed(owner.trigger);
		}
		case 'program': {
			return owner.removed !== null || (owner.trigger !== null && !listed(owner.trigger));
		}
		case 'area': {
			return false;
		}
	}
}

export function brnTooltipFollowsHover(state: OpenState): boolean {
	return state.mode.kind === 'hovering';
}

function openInstant(state: OpenState): BrnTooltipInstant | null {
	const owner = state.owner;
	if (owner.kind !== 'trigger' || owner.gesture.kind !== 'hover') return null;
	if (owner.gesture.via === 'focus') return 'focus';
	return owner.gesture.warm ? 'delay' : null;
}

function dismissInstant(reason: BrnTooltipChangeReason): BrnTooltipInstant | null {
	switch (reason) {
		case 'escape-key':
		case 'trigger-press': {
			return 'dismiss';
		}
		case 'sibling-open':
		case 'none': {
			return 'delay';
		}
		case 'trigger-hover':
		case 'trigger-focus':
		case 'outside-press':
		case 'close-press':
		case 'focus-out':
		case 'imperative-action':
		case 'disabled':
		case 'scroll':
		case 'cancel-open':
		case 'item-press':
		case 'list-navigation': {
			return null;
		}
	}
}

function closeInstant(state: ClosingState): BrnTooltipInstant | null {
	switch (state.cause) {
		case 'hover-ended': {
			return null;
		}
		case 'dismissed': {
			return dismissInstant(state.reason);
		}
	}
}

export function brnTooltipInstant(state: BrnPopoverState): BrnTooltipInstant | null {
	switch (state.kind) {
		case 'open': {
			return openInstant(state);
		}
		case 'closing': {
			return closeInstant(state);
		}
		case 'closed':
		case 'destroyed': {
			return null;
		}
	}
}
