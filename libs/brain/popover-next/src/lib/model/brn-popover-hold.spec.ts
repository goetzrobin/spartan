import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverPresent } from './brn-popover-derived';
import { type BrnPopoverChange, type BrnPopoverEvent, type BrnPopoverState, toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const controlled = brnDefaultContext(true);
const free = brnDefaultContext(false);

const holdLast: BrnPopoverEvent = { type: 'hold', change: { open: false, reason: 'none', trigger: null } };

function run(state: BrnPopoverState, context = controlled, ...events: BrnPopoverEvent[]) {
	let current = state;
	const commands: string[] = [];
	let lastClose: BrnPopoverChange | null = null;
	for (const event of events) {
		const sent: BrnPopoverEvent =
			event === holdLast && lastClose !== null ? { type: 'hold', change: lastClose } : event;
		const step = nextBrnPopoverState(current, sent, context);
		if (step.request?.open === false) lastClose = step.request;
		current = step.state;
		commands.push(...step.commands.map((command) => command.type));
	}
	return { state: current, commands };
}

function openOn(context = controlled): BrnPopoverState {
	return run(initialBrnPopoverState(false, context), context, { type: 'open-input', open: true }).state;
}

describe('a close asked to keep the popup mounted', () => {
	it.each([
		{ name: 'one close', closes: 1 },
		{ name: 'a second close during the wait', closes: 2 },
	])(
		'keeps a controlled popup mounted when the hold came while the close was only requested, with $name [conformance-15-17]',
		({ closes }) => {
			const escapes: BrnPopoverEvent[] = Array.from({ length: closes }, () => ({ type: 'escape-key' }));
			const held = run(openOn(), controlled, escapes[0] ?? { type: 'escape-key' }, holdLast, ...escapes.slice(1));
			expect(held.state.kind === 'open' && held.state.closeRequested?.held).toBe(true);

			const closed = run(held.state, controlled, { type: 'open-input', open: false }, { type: 'exit-finished' });
			expect(closed.state.kind).toBe('closing');
			expect(closed.commands).not.toContain('emit-change-complete');
			expect(closed.commands).not.toContain('unmount-view');

			const unmounted = run(closed.state, controlled, { type: 'unmount' });
			expect(unmounted.state.kind).toBe('closed');
			expect(unmounted.commands).toContain('unmount-view');
		},
	);

	it('finishes and completes a controlled close that was not held', () => {
		const requested = run(openOn(), controlled, { type: 'escape-key' });
		const closed = run(requested.state, controlled, { type: 'open-input', open: false }, { type: 'exit-finished' });
		expect(closed.state.kind).toBe('closed');
		expect(closed.commands).toContain('emit-change-complete');
	});

	it('ignores a hold on an open popover with no close requested', () => {
		const open = run(initialBrnPopoverState(false, free), free, { type: 'trigger-press', trigger: T1, input: 'mouse' });
		const held = run(open.state, free, holdLast);
		expect(held.state).toBe(open.state);
	});
});

describe('brnPopoverPresent', () => {
	it('is true while the popup is open or closing, and false once closed, kept or not', () => {
		const keeping = { ...free, keepMounted: true };
		const open = run(initialBrnPopoverState(false, keeping), keeping, {
			type: 'trigger-press',
			trigger: T1,
			input: 'mouse',
		}).state;
		const closing = run(open, keeping, { type: 'escape-key' }).state;
		const kept = run(closing, keeping, { type: 'exit-finished' }).state;
		expect([open, closing, kept].map((state) => [state.kind, brnPopoverPresent(state)])).toEqual([
			['open', true],
			['closing', true],
			['closed', false],
		]);
		expect(kept.kind === 'closed' && kept.kept).toBe(true);
		expect(brnPopoverPresent({ kind: 'destroyed' })).toBe(false);
	});
});
