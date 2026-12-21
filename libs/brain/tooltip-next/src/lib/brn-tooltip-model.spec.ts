import type { BrnPopoverChangeReason, BrnPopoverState } from '@spartan-ng/brain/popover-next';
import { brnTooltipInstant } from './brn-tooltip-model';

type ClosingState = Extract<BrnPopoverState, { kind: 'closing' }>;

const closing = (cause: ClosingState['cause'], reason: BrnPopoverChangeReason): ClosingState => ({
	kind: 'closing',
	owner: { kind: 'program', trigger: null, fallback: null, removed: null },
	openRequested: null,
	pressed: null,
	reason,
	cause,
	by: { kind: 'request', press: null },
	exit: 'unmount',
	placedBy: 'engine',
	closes: 1,
	allowed: [1],
	pendingOpen: null,
	end: 'closed',
});

describe('brnTooltipInstant while closing', () => {
	it('never skips the exit when a hover ends, whatever the reason', () => {
		expect(brnTooltipInstant(closing('hover-ended', 'none'))).toBeNull();
		expect(brnTooltipInstant(closing('hover-ended', 'trigger-hover'))).toBeNull();
	});

	it('closes a dismissed tooltip without delay when a sibling opened or its owner went away', () => {
		expect(brnTooltipInstant(closing('dismissed', 'sibling-open'))).toBe('delay');
		expect(brnTooltipInstant(closing('dismissed', 'none'))).toBe('delay');
	});

	it('marks escape and press dismissals, and nothing for the other reasons', () => {
		expect(brnTooltipInstant(closing('dismissed', 'escape-key'))).toBe('dismiss');
		expect(brnTooltipInstant(closing('dismissed', 'trigger-press'))).toBe('dismiss');
		expect(brnTooltipInstant(closing('dismissed', 'outside-press'))).toBeNull();
	});
});
