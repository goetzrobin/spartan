import type { BrnPopoverChangeReason, BrnPopoverState } from './brn-popover-model';

export function brnPopoverReason(state: BrnPopoverState): BrnPopoverChangeReason | null {
	switch (state.kind) {
		case 'closing': {
			return state.reason;
		}
		case 'closed':
		case 'suspended': {
			return state.lastClose?.reason ?? null;
		}
		case 'open':
		case 'destroyed': {
			return null;
		}
	}
}
