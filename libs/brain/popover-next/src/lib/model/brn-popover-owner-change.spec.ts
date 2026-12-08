import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverOwnerChange } from './brn-popover-derived';
import { type BrnPopoverEvent, type BrnPopoverState, toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const context = brnDefaultContext(false);

function after(state: BrnPopoverState, event: BrnPopoverEvent): BrnPopoverState {
	return nextBrnPopoverState(state, event, context).state;
}

describe('brnPopoverOwnerChange', () => {
	const closed = initialBrnPopoverState(false, context);
	const openT1 = after(closed, { type: 'trigger-press', trigger: T1, input: 'mouse' });
	const openT2 = after(openT1, { type: 'trigger-press', trigger: T2, input: 'mouse' });
	const closing = after(openT2, { type: 'escape-key' });

	it('reports the trigger whose content is shown before and after a step', () => {
		expect(brnPopoverOwnerChange(closed, openT1)).toEqual({ from: null, to: T1 });
		expect(brnPopoverOwnerChange(openT1, openT2)).toEqual({ from: T1, to: T2 });
		expect(brnPopoverOwnerChange(openT2, closing)).toEqual({ from: T2, to: null });
	});

	it('reports nothing when the shown trigger stays, or when the popover is destroyed', () => {
		expect(brnPopoverOwnerChange(openT1, openT1)).toBeNull();
		expect(brnPopoverOwnerChange(closing, after(closing, { type: 'exit-finished' }))).toBeNull();
		expect(brnPopoverOwnerChange(openT1, { kind: 'destroyed' })).toBeNull();
	});
});
