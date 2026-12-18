import { brnDefaultContext } from './brn-popover-context';
import { brnDecisionCloses, brnPopoverDecision } from './brn-popover-decision';
import { brnPopoverReason } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const dialog: BrnPopoverContext = { ...brnDefaultContext(false), modal: true, closePart: true };
const controlled: BrnPopoverContext = { ...brnDefaultContext(true), modal: true, closePart: true };
const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse', action: 'activate' };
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
});
