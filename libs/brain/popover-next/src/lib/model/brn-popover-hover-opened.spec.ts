import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverHoverOpenedBy } from './brn-popover-derived';
import { type BrnPopoverEvent, type BrnPopoverState, toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const free = brnDefaultContext(false);

function run(events: readonly BrnPopoverEvent[]): BrnPopoverState {
	return events.reduce(
		(state, event) => nextBrnPopoverState(state, event, free).state,
		initialBrnPopoverState(false, free),
	);
}

const hoverOpen: BrnPopoverEvent[] = [{ type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false }];

describe('brnPopoverHoverOpenedBy', () => {
	it('is true for the trigger whose hover opened the popover', () => {
		expect(brnPopoverHoverOpenedBy(run(hoverOpen), T1)).toBe(true);
	});

	it('is false for another trigger and for no trigger', () => {
		expect(brnPopoverHoverOpenedBy(run(hoverOpen), T2)).toBe(false);
		expect(brnPopoverHoverOpenedBy(run(hoverOpen), null)).toBe(false);
	});

	it('is false when a press or a focus opened the popover, and while closed', () => {
		expect(
			brnPopoverHoverOpenedBy(run([{ type: 'trigger-press', trigger: T1, input: 'mouse', action: 'activate' }]), T1),
		).toBe(false);
		expect(
			brnPopoverHoverOpenedBy(run([{ type: 'hover-enter', trigger: T1, delay: 0, via: 'focus', warm: false }]), T1),
		).toBe(false);
		expect(brnPopoverHoverOpenedBy(run([]), T1)).toBe(false);
	});
});
