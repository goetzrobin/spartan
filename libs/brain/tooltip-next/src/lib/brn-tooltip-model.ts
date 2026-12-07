import type { BrnPopoverReason, BrnPopoverState } from '@spartan-ng/brain/popover-next';

export type BrnTooltipReason = BrnPopoverReason;
export type BrnTooltipInstant = 'delay' | 'focus' | 'dismiss';

export interface BrnTooltipChangeDetails {
	readonly open: boolean;
	readonly reason: BrnTooltipReason;
	readonly trigger: string | null;
	cancel(): void;
}

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;

export function brnTooltipFollowsHover(state: OpenState): boolean {
	return state.mode.kind === 'hovering';
}

function openInstant(state: OpenState): BrnTooltipInstant | null {
	const owner = state.owner;
	if (owner.kind !== 'trigger' || owner.gesture.kind !== 'hover') return null;
	if (owner.gesture.via === 'focus') return 'focus';
	return owner.gesture.warm ? 'delay' : null;
}

function dismissInstant(reason: BrnTooltipReason): BrnTooltipInstant | null {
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
		case 'scroll':
		case 'cancel-open':
		case 'item-press': {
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
