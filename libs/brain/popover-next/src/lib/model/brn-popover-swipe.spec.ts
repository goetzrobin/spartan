import { brnDefaultContext } from './brn-popover-context';
import { brnDecisionAwaitsOpenInput, brnDecisionCloses, brnPopoverDecision } from './brn-popover-decision';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { brnPopoverReason } from './brn-popover-reason';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const dialog: BrnPopoverContext = { ...brnDefaultContext(false), modal: true, closePart: true };
const controlled: BrnPopoverContext = { ...brnDefaultContext(true), modal: true, closePart: true };
const press: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};
const swipe: BrnPopoverEvent = { type: 'swipe-dismiss' };

function opened(context: BrnPopoverContext): BrnPopoverState {
	const pressed = nextBrnPopoverState(initialBrnPopoverState(false, context), press, context).state;
	return context.controlled ? nextBrnPopoverState(pressed, { type: 'open-input', open: true }, context).state : pressed;
}

describe('swipe-dismiss', () => {
	it('closes an open popup with the reason swipe, the way a close part does', () => {
		const step = nextBrnPopoverState(opened(dialog), swipe, dialog);
		expect(step.request).toEqual({ open: false, reason: 'swipe', trigger: T1 });
		expect(step.state).toMatchObject({ kind: 'closing', reason: 'swipe', cause: 'dismissed' });
		expect(brnPopoverReason(step.state)).toBe('swipe');
	});

	it('answers the sender through the decision: a granted request closes, a refused one does not', () => {
		const step = nextBrnPopoverState(opened(dialog), swipe, dialog);
		const granted = brnPopoverDecision(step, () => ({ kind: 'allowed', exit: 'unmount', propagation: 'allowed' }));
		const refused = brnPopoverDecision(step, () => ({ kind: 'refused', propagation: 'allowed' }));
		expect([brnDecisionCloses(granted), brnDecisionCloses(refused)]).toEqual([true, false]);
	});

	it('only asks to close while controlled, and closes with the reason swipe once the parent agrees', () => {
		const step = nextBrnPopoverState(opened(controlled), swipe, controlled);
		expect(step.request).toEqual({ open: false, reason: 'swipe', trigger: T1 });
		expect(step.state).toMatchObject({ kind: 'open' });
		const closed = nextBrnPopoverState(step.state, { type: 'open-input', open: false }, controlled);
		expect(closed.state).toMatchObject({ kind: 'closing', reason: 'swipe' });
	});

	it('asks nothing while closed, so the decision does not close', () => {
		const step = nextBrnPopoverState(initialBrnPopoverState(false, dialog), swipe, dialog);
		expect(step.request).toBeNull();
		expect(brnDecisionCloses(brnPopoverDecision(step, () => ({ kind: 'refused', propagation: 'allowed' })))).toBe(
			false,
		);
	});

	it('tells a granted close that waits for the open input from one that closes now and from a refused one', () => {
		const allowed = () => ({ kind: 'allowed', exit: 'unmount', propagation: 'allowed' }) as const;
		const waiting = brnPopoverDecision(nextBrnPopoverState(opened(controlled), swipe, controlled), allowed);
		const closing = brnPopoverDecision(nextBrnPopoverState(opened(dialog), swipe, dialog), allowed);
		const refused = brnPopoverDecision(nextBrnPopoverState(opened(controlled), swipe, controlled), () => ({
			kind: 'refused',
			propagation: 'allowed',
		}));
		const idle = brnPopoverDecision(nextBrnPopoverState(initialBrnPopoverState(false, dialog), swipe, dialog), allowed);
		expect([waiting, closing, refused, idle].map(brnDecisionAwaitsOpenInput)).toEqual([true, false, false, false]);
		expect([waiting, closing].map(brnDecisionCloses)).toEqual([true, true]);
	});
});

describe('swipe-open', () => {
	const listed = (context: BrnPopoverContext): BrnPopoverContext => ({
		...context,
		triggerPress: new Map([[T1, 'ignored']]),
	});
	const swipeOpen: BrnPopoverEvent = { type: 'swipe-open', trigger: T1, input: 'touch' };

	it('opens a closed popup from a registered trigger with the reason swipe', () => {
		const step = nextBrnPopoverState(initialBrnPopoverState(false, listed(dialog)), swipeOpen, listed(dialog));
		expect(step.request).toEqual({ open: true, reason: 'swipe', trigger: T1 });
		expect(step.state).toMatchObject({ kind: 'open', owner: { kind: 'trigger', trigger: T1 } });
	});

	it('ignores a trigger that is not registered or is disabled', () => {
		const unlisted = nextBrnPopoverState(initialBrnPopoverState(false, dialog), swipeOpen, dialog);
		expect(unlisted.state.kind).toBe('closed');
		const disabled: BrnPopoverContext = { ...listed(dialog), disabledTriggers: new Set([T1]) };
		expect(nextBrnPopoverState(initialBrnPopoverState(false, disabled), swipeOpen, disabled).state.kind).toBe('closed');
	});

	it('only asks to open while controlled', () => {
		const step = nextBrnPopoverState(initialBrnPopoverState(false, listed(controlled)), swipeOpen, listed(controlled));
		expect(step.request).toEqual({ open: true, reason: 'swipe', trigger: T1 });
		expect(step.state.kind).toBe('closed');
	});

	it('reopens a closing popup with the reason swipe', () => {
		const closing = nextBrnPopoverState(opened(listed(dialog)), swipe, listed(dialog)).state;
		const step = nextBrnPopoverState(closing, swipeOpen, listed(dialog));
		expect(step.request).toEqual({ open: true, reason: 'swipe', trigger: T1 });
		expect(step.state.kind).toBe('open');
	});
});
