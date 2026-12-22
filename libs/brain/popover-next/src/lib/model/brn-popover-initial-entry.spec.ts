import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverEntering, brnPopoverInstant } from './brn-popover-derived';
import { type BrnPopoverEvent, type BrnPopoverState, toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const free = brnDefaultContext(false);
const controlled = brnDefaultContext(true);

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
		const state = run([{ type: 'created-open' }, { type: 'parts-settled-entering', trigger: T1, instant: null }]);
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
		expect(run([{ type: 'parts-settled-entering', trigger: T1, instant: null }]).kind).toBe('closed');
	});

	it('carries the instant its parent entered with from the settled parts until its own entry is finished', () => {
		const entering = run([{ type: 'created-open' }, { type: 'parts-settled-entering', trigger: T1, instant: 'click' }]);
		expect(brnPopoverInstant(entering, 'press-popup')).toBe('click');
		const started = nextBrnPopoverState(entering, { type: 'enter-started' }, free).state;
		expect(brnPopoverInstant(started, 'press-popup')).toBe('click');
		const finished = nextBrnPopoverState(started, { type: 'enter-finished' }, free).state;
		expect(brnPopoverInstant(finished, 'press-popup')).toBeNull();
	});

	it('inherits no instant when its parts settle while nothing enters', () => {
		const state = run([{ type: 'created-open' }, { type: 'parts-settled', trigger: T1 }]);
		expect(brnPopoverInstant(state, 'press-popup')).toBeNull();
	});

	it('takes the inherited instant on a popover the open input opened, while its first frame has not started', () => {
		const opened = nextBrnPopoverState(
			initialBrnPopoverState(false, controlled),
			{ type: 'open-input', open: true },
			controlled,
		).state;
		const settled = { type: 'parts-settled-entering', trigger: T1, instant: 'click' } as const;
		expect(brnPopoverInstant(nextBrnPopoverState(opened, settled, controlled).state, 'press-popup')).toBe('click');

		const started = nextBrnPopoverState(opened, { type: 'enter-started' }, controlled).state;
		expect(brnPopoverInstant(nextBrnPopoverState(started, settled, controlled).state, 'press-popup')).toBeNull();
	});

	const initialOpen = (entry: 'still' | 'with-parent') => ({ type: 'open-input-initial', open: true, entry }) as const;

	it('opens still, without an entry, on the open input it was created with', () => {
		const closed = initialBrnPopoverState(false, controlled);
		const opened = nextBrnPopoverState(closed, initialOpen('still'), controlled);
		expect(opened.request).toBeNull();
		expect(opened.state).toMatchObject({ kind: 'open', entering: { kind: 'none' } });
		const later = nextBrnPopoverState(closed, { type: 'open-input', open: true }, controlled);
		expect(later.state).toMatchObject({ kind: 'open', entering: { kind: 'own' } });
	});

	it('enters with its parent on the open input it was created with, with the instant of the parent', () => {
		const opened = nextBrnPopoverState(
			initialBrnPopoverState(false, controlled),
			initialOpen('with-parent'),
			controlled,
		).state;
		expect(opened).toMatchObject({ kind: 'open', entering: { kind: 'own' } });
		const settled = { type: 'parts-settled-entering', trigger: T1, instant: 'click' } as const;
		expect(brnPopoverInstant(nextBrnPopoverState(opened, settled, controlled).state, 'press-popup')).toBe('click');
	});

	it('drops the inherited instant when the popover closes and opens again', () => {
		const state = run([
			{ type: 'created-open' },
			{ type: 'parts-settled-entering', trigger: T1, instant: 'click' },
			{ type: 'program-close' },
			{ type: 'exit-finished' },
			{ type: 'program-open', trigger: null },
		]);
		expect(state.kind).toBe('open');
		expect(brnPopoverInstant(state, 'press-popup')).toBeNull();
	});
});
