import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverEntering } from './brn-popover-derived';
import { type BrnPopoverEvent, type BrnPopoverState, toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const free = brnDefaultContext(false);

function run(events: readonly BrnPopoverEvent[]): BrnPopoverState {
	return events.reduce(
		(state, event) => nextBrnPopoverState(state, event, free).state,
		initialBrnPopoverState(false, free),
	);
}

describe('the entry of a popover that is open from the start', () => {
	it('opens a defaultOpen popover without its enter transition, as one open on the first render', () => {
		const state = run([{ type: 'created-open' }, { type: 'parts-settled', trigger: T1 }]);
		expect(state.kind).toBe('open');
		expect(brnPopoverEntering(state)).toBe(false);
	});

	it('plays the enter transition of a defaultOpen popover whose parts settle while its parent enters', () => {
		const state = run([{ type: 'created-open' }, { type: 'parts-settled-entering', trigger: T1 }]);
		expect(state.kind).toBe('open');
		expect(brnPopoverEntering(state)).toBe(true);
	});

	it('plays the enter transition again when the popover is closed and opened later', () => {
		const state = run([
			{ type: 'created-open' },
			{ type: 'parts-settled', trigger: T1 },
			{ type: 'program-close' },
			{ type: 'exit-finished' },
			{ type: 'program-open', trigger: null },
		]);
		expect(state.kind).toBe('open');
		expect(brnPopoverEntering(state)).toBe(true);
	});

	it('does not open on settled parts without a defaultOpen request', () => {
		expect(run([{ type: 'parts-settled-entering', trigger: T1 }]).kind).toBe('closed');
	});
});
