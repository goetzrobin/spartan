import type { BrnMs } from '@spartan-ng/brain/core/pure';
import type {
	BrnFocusDestination,
	BrnHoverReason,
	BrnHoverSource,
	BrnHoverVia,
	BrnPendingOpen,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnTriggerId,
} from './brn-popover-model';
import { brnHoverReason } from './brn-popover-owner';

export function brnFocusLeaveDismisses(
	event: Extract<BrnPopoverEvent, { type: 'hover-leave' }>,
	context: BrnPopoverContext,
): boolean {
	switch (event.via) {
		case 'hover': {
			return false;
		}
		case 'focus': {
			return focusLeftElsewhere(event.to, context) && context.focusLeaveElsewhere === 'dismisses';
		}
	}
}

function focusLeftElsewhere(to: BrnFocusDestination, context: BrnPopoverContext): boolean {
	switch (to.kind) {
		case 'trigger': {
			return context.disabledTriggers.has(to.trigger);
		}
		case 'elsewhere': {
			return true;
		}
	}
}

export function brnLeavesPending(pending: BrnPendingOpen | null, from: BrnHoverSource): boolean {
	switch (from.kind) {
		case 'popup': {
			return true;
		}
		case 'trigger': {
			return pending === null || pending.trigger === from.trigger;
		}
	}
}

export function brnUnhighlightsPending(pending: BrnPendingOpen | null, trigger: BrnTriggerId): boolean {
	return pending === null || pending.trigger === trigger;
}

export type BrnLeaveAwaits = 'nested' | 'nothing';

export interface BrnHoverEnd {
	readonly from: BrnHoverSource;
	readonly closeDelay: BrnMs;
	readonly endReason: BrnHoverReason;
	readonly awaits: BrnLeaveAwaits;
}

function awaitsAfter(via: BrnHoverVia): BrnLeaveAwaits {
	switch (via) {
		case 'hover': {
			return 'nested';
		}
		case 'focus': {
			return 'nothing';
		}
	}
}

export function brnLeaveEnd(event: Extract<BrnPopoverEvent, { type: 'hover-leave' }>): BrnHoverEnd {
	return {
		from: event.from,
		closeDelay: event.closeDelay,
		endReason: brnHoverReason(event.via),
		awaits: awaitsAfter(event.via),
	};
}

export function brnAbandonedEnd(event: Extract<BrnPopoverEvent, { type: 'trigger-abandoned' }>): BrnHoverEnd {
	return {
		from: { kind: 'trigger', trigger: event.trigger },
		closeDelay: event.closeDelay,
		endReason: 'trigger-hover',
		awaits: 'nothing',
	};
}
