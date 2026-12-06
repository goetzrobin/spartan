import type { BrnPopoverReason, BrnPopoverState } from '@spartan-ng/brain/popover-next';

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
	return state.hover === 'impatient' || state.hover === 'patient' || state.hover === 'leaving';
}

export function brnTooltipInstantFor(open: boolean, reason: BrnTooltipReason, warm: boolean): BrnTooltipInstant | null {
	if (open) {
		if (reason === 'trigger-focus') return 'focus';
		return warm ? 'delay' : null;
	}
	if (reason === 'escape-key' || reason === 'trigger-press') return 'dismiss';
	return reason === 'none' ? 'delay' : null;
}
