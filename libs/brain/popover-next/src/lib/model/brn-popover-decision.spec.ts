import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnPropagation,
	type BrnRequestAnswer,
	brnDecisionCloses,
	brnDecisionOpens,
	brnEscapeDecision,
	brnPopoverDecision,
} from './brn-popover-decision';
import { type BrnPopoverEvent, type BrnPopoverStep, toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const context = brnDefaultContext(false);
const escape: BrnPopoverStep = nextBrnPopoverState(
	initialBrnPopoverState(true, context),
	{ type: 'escape-key' },
	context,
);

const ANSWERS: readonly { answer: BrnRequestAnswer; dismissed: boolean; propagation: BrnPropagation }[] = [
	{ answer: { kind: 'allowed', exit: 'unmount', propagation: 'stopped' }, dismissed: true, propagation: 'stopped' },
	{ answer: { kind: 'allowed', exit: 'hold', propagation: 'allowed' }, dismissed: true, propagation: 'allowed' },
	{ answer: { kind: 'refused', propagation: 'stopped' }, dismissed: false, propagation: 'stopped' },
	{ answer: { kind: 'refused', propagation: 'allowed' }, dismissed: false, propagation: 'allowed' },
];

describe('brnEscapeDecision', () => {
	it('asks to close on Escape', () => {
		expect(escape.request).toEqual(expect.objectContaining({ open: false, reason: 'escape-key' }));
	});

	it.each(ANSWERS)(
		'an Escape answered $answer.kind with propagation $answer.propagation dismisses: $dismissed',
		({ answer, dismissed, propagation }) => {
			expect(brnEscapeDecision(brnPopoverDecision(escape, () => answer))).toEqual({ dismissed, propagation });
		},
	);

	it('lets an Escape that asked nothing propagate', () => {
		const ignored = nextBrnPopoverState(initialBrnPopoverState(false, context), { type: 'escape-key' }, context);
		expect(ignored.request).toBeNull();
		expect(brnEscapeDecision(brnPopoverDecision(ignored, () => ({ kind: 'refused', propagation: 'stopped' })))).toEqual(
			{ dismissed: false, propagation: 'allowed' },
		);
	});
});

describe('brnDecisionOpens', () => {
	const allow = (): BrnRequestAnswer => ({ kind: 'allowed', exit: 'unmount', propagation: 'allowed' });
	const refuse = (): BrnRequestAnswer => ({ kind: 'refused', propagation: 'allowed' });
	const closed = initialBrnPopoverState(false, context);
	const press = (trigger: string): BrnPopoverEvent => ({
		type: 'trigger-press',
		trigger: toBrnTriggerId(trigger),
		input: 'mouse',
		action: 'activate',
	});

	it('is true for a granted open from a closed popover and false for the close that follows', () => {
		const opening = nextBrnPopoverState(closed, press('t1'), context);
		const opens = brnPopoverDecision(opening, allow);
		expect(brnDecisionOpens(closed, opens)).toBe(true);
		expect(brnDecisionCloses(opens)).toBe(false);
		const closes = brnPopoverDecision(nextBrnPopoverState(opening.state, press('t1'), context), allow);
		expect(brnDecisionOpens(opening.state, closes)).toBe(false);
		expect(brnDecisionCloses(closes)).toBe(true);
	});

	it('is false when the open is refused or nothing was asked', () => {
		expect(
			brnDecisionOpens(closed, brnPopoverDecision(nextBrnPopoverState(closed, press('t1'), context), refuse)),
		).toBe(false);
		const nothing = nextBrnPopoverState(closed, { type: 'escape-key' }, context);
		expect(brnDecisionOpens(closed, brnPopoverDecision(nothing, allow))).toBe(false);
	});

	it('is false when an open popover switches to another trigger, although the change says open', () => {
		const open = nextBrnPopoverState(closed, press('t1'), context).state;
		const switched = brnPopoverDecision(nextBrnPopoverState(open, press('t2'), context), allow);
		expect(switched.kind === 'granted' && switched.change.open).toBe(true);
		expect(brnDecisionOpens(open, switched)).toBe(false);
	});
});
