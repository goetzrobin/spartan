import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnPropagation,
	type BrnRequestAnswer,
	brnDecisionCloses,
	brnDecisionOpens,
	brnEscapeDecision,
	brnPopoverDecision,
	brnRequestKept,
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
		release: 'consumed',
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

describe('a close request from a close watcher', () => {
	const open = initialBrnPopoverState(true, context);
	const nested = { ...context, bubbles: { escapeKey: true, itemPress: true, popupTab: true } };
	const request = (cancelable: boolean, from = context) =>
		nextBrnPopoverState(open, { type: 'close-requested', cancelable }, from);
	const refuse = (): BrnRequestAnswer => ({ kind: 'refused', propagation: 'allowed' });

	it('asks to close with the reason close-watcher and never bubbles, even where Escape would', () => {
		expect(request(true).request).toEqual(expect.objectContaining({ open: false, reason: 'close-watcher' }));
		expect(request(true, nested).commands.map((command) => command.type)).not.toContain('bubble');
		expect(request(true).state).toMatchObject({ kind: 'closing', reason: 'close-watcher' });
	});

	it('closes even when the parent refuses a request that cannot be prevented, and keeps nothing', () => {
		const step = request(false);
		expect(step.request === null ? null : step.refused).toEqual({ kind: 'not-cancelable' });
		const decision = brnPopoverDecision(step, refuse);
		expect(decision).toMatchObject({ kind: 'granted', change: { open: false, reason: 'close-watcher' } });
		expect(brnDecisionCloses(decision)).toBe(true);
		expect(brnRequestKept(decision)).toBe(false);
	});

	it('stays open when the parent refuses a request that can be prevented, and keeps the watcher', () => {
		const decision = brnPopoverDecision(request(true), refuse);
		expect(decision.kind).toBe('refused');
		expect(brnRequestKept(decision)).toBe(true);
	});

	it('counts a request that asked nothing as kept, so its cancel is prevented and the watcher stays', () => {
		const closed = initialBrnPopoverState(false, context);
		const nothing = nextBrnPopoverState(closed, { type: 'close-requested', cancelable: true }, context);
		expect(nothing.request).toBeNull();
		expect(brnRequestKept(brnPopoverDecision(nothing, refuse))).toBe(true);
	});

	it('does nothing while closed', () => {
		const closed = initialBrnPopoverState(false, context);
		const step = nextBrnPopoverState(closed, { type: 'close-requested', cancelable: false }, context);
		expect(step).toMatchObject({ state: closed, commands: [], request: null });
	});
});
