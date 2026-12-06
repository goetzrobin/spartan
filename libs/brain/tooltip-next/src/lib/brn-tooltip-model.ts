import type { BrnHoverVia, BrnPopoverReason, BrnPopoverState } from '@spartan-ng/brain/popover-next';

export type BrnTooltipReason = BrnPopoverReason | 'trigger-focus' | 'disabled';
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

export function brnTooltipHoverVia(reason: 'trigger-hover' | 'trigger-focus'): BrnHoverVia {
	switch (reason) {
		case 'trigger-hover': {
			return 'hover';
		}
		case 'trigger-focus': {
			return 'focus';
		}
	}
}

export function brnTooltipInstantFor(open: boolean, reason: BrnTooltipReason, warm: boolean): BrnTooltipInstant | null {
	if (open) {
		if (reason === 'trigger-focus') return 'focus';
		return warm ? 'delay' : null;
	}
	if (reason === 'escape-key' || reason === 'trigger-press') return 'dismiss';
	return reason === 'none' ? 'delay' : null;
}
