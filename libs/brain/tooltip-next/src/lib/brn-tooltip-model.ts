import type { BrnPopoverReason, BrnPopoverState } from '@spartan-ng/brain/popover-next';
import type { BrnTooltipOpenedBy } from './model/brn-tooltip-group-model';

export type BrnTooltipReason = BrnPopoverReason;
export type BrnTooltipInstant = 'delay' | 'focus' | 'dismiss';

export interface BrnTooltipChangeDetails {
	readonly open: boolean;
	readonly reason: BrnTooltipReason;
	readonly trigger: string | null;
	cancel(): void;
}

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export function brnTooltipFollowsHover(state: OpenState): boolean {
	return state.mode.kind === 'hovering';
}

function openInstant(state: OpenState): BrnTooltipInstant | null {
	const owner = state.owner;
	if (owner.kind !== 'trigger' || owner.gesture.kind !== 'hover') return null;
	if (owner.gesture.via === 'focus') return 'focus';
	return owner.gesture.warm ? 'delay' : null;
}

function closeInstant(reason: BrnTooltipReason): BrnTooltipInstant | null {
	switch (reason) {
		case 'escape-key':
		case 'trigger-press': {
			return 'dismiss';
		}
		case 'sibling-opened':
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
		case 'scroll': {
			return null;
		}
	}
}

export function brnTooltipInstant(state: BrnPopoverState): BrnTooltipInstant | null {
	switch (state.kind) {
		case 'open': {
			return openInstant(state);
		}
		case 'closing': {
			return closeInstant(state.reason);
		}
		case 'closed':
		case 'destroyed': {
			return null;
		}
	}
}

export function brnTooltipOpenedBy(state: OpenState): BrnTooltipOpenedBy {
	const owner = state.owner;
	switch (owner.kind) {
		case 'program': {
			return 'program';
		}
		case 'trigger': {
			return owner.gesture.kind === 'hover' ? 'hover' : 'press';
		}
	}
}

export interface BrnTooltipMembership {
	readonly opened: BrnTooltipOpenedBy | null;
	readonly closed: boolean;
	readonly hidden: boolean;
}

function shows(state: BrnPopoverState): boolean {
	return state.kind === 'open' || state.kind === 'closing';
}

function openedNow(before: BrnPopoverState, after: OpenState): BrnTooltipOpenedBy | null {
	const by = brnTooltipOpenedBy(after);
	if (before.kind !== 'open') return by;
	const same = before.owner.trigger === after.owner.trigger && brnTooltipOpenedBy(before) === by;
	return same ? null : by;
}

export function brnTooltipMembership(before: BrnPopoverState, after: BrnPopoverState): BrnTooltipMembership {
	return {
		opened: after.kind === 'open' ? openedNow(before, after) : null,
		closed: before.kind === 'open' && after.kind !== 'open',
		hidden: shows(before) && !shows(after),
	};
}
