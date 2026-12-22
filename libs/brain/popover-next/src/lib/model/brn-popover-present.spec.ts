import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverPresent } from './brn-popover-derived';
import { type BrnPopoverEvent, type BrnPopoverState, toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const keeping = { ...brnDefaultContext(false), keepMounted: true };

function after(state: BrnPopoverState, event: BrnPopoverEvent): BrnPopoverState {
	return nextBrnPopoverState(state, event, keeping).state;
}

describe('brnPopoverPresent', () => {
	it('is true while the popup is open or closing, and false once closed, kept or not', () => {
		const open = after(initialBrnPopoverState(false, keeping), {
			type: 'trigger-press',
			trigger: T1,
			input: 'mouse',
			action: 'activate',
			release: 'consumed',
		});
		const closing = after(open, { type: 'escape-key' });
		const kept = after(closing, { type: 'exit-finished' });
		expect([open, closing, kept].map((state) => [state.kind, brnPopoverPresent(state)])).toEqual([
			['open', true],
			['closing', true],
			['closed', false],
		]);
		expect(kept.kind === 'closed' && kept.kept).toBe(true);
		expect(brnPopoverPresent({ kind: 'destroyed' })).toBe(false);
	});
});
