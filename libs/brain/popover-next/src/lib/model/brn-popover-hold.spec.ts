import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const plain = brnDefaultContext(false);
const controlled = brnDefaultContext(true);

const escape: BrnPopoverEvent = { type: 'escape-key' };
const hold: BrnPopoverEvent = { type: 'hold', close: 1 };
const closeInput: BrnPopoverEvent = { type: 'open-input', open: false };
const exitFinished: BrnPopoverEvent = { type: 'exit-finished' };

function run(context: BrnPopoverContext, events: readonly BrnPopoverEvent[], from: BrnPopoverState) {
	let state = from;
	const steps: BrnPopoverStep[] = [];
	for (const event of events) {
		const step = nextBrnPopoverState(state, event, context);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}

function completions(steps: readonly BrnPopoverStep[]) {
	return steps.flatMap((step) => step.commands.filter((command) => command.type === 'emit-change-complete'));
}

const openControlled = initialBrnPopoverState(true, controlled);
const openPlain = initialBrnPopoverState(true, plain);

describe('a hold on a requested close', () => {
	it('keeps a controlled popup mounted when the hold comes before the parent closes it [conformance-15-17]', () => {
		const { state, steps } = run(controlled, [escape, hold, closeInput, exitFinished], openControlled);
		expect(steps[1]?.state).toMatchObject({ kind: 'open', closeRequested: { reason: 'escape-key', exit: 'hold' } });
		expect(state).toMatchObject({ kind: 'closing', reason: 'escape-key', exit: 'hold' });
		expect(completions(steps)).toEqual([]);
	});

	it('keeps the hold through a second close asked for while the first one waits [conformance-15-17]', () => {
		const { state } = run(controlled, [escape, hold, escape, closeInput, exitFinished], openControlled);
		expect(state).toMatchObject({ kind: 'closing', exit: 'hold' });
	});

	it('holds a close that started before the hold came, and reports no completion [conformance-27]', () => {
		const { state, steps } = run(controlled, [escape, closeInput, hold, exitFinished], openControlled);
		expect(state).toMatchObject({ kind: 'closing', exit: 'hold' });
		expect(completions(steps)).toEqual([]);
	});

	it('ignores a hold while open with no close asked for, so a later close unmounts', () => {
		const { state, steps } = run(plain, [hold, escape, exitFinished], openPlain);
		expect(steps[0]?.state).toBe(openPlain);
		expect(state).toMatchObject({ kind: 'closed', kept: false });
		expect(completions(steps)).toEqual([{ type: 'emit-change-complete', open: false }]);
	});

	it('unmounts a held popup on unmount and reports the close complete', () => {
		const { state, steps } = run(plain, [escape, hold, exitFinished, { type: 'program-unmount' }], openPlain);
		expect(steps[2]?.state).toMatchObject({ kind: 'closing', exit: 'hold' });
		expect(state).toMatchObject({ kind: 'closed', kept: false });
		expect(steps[3]?.commands).toContainEqual({ type: 'unmount-view' });
		expect(completions(steps)).toEqual([{ type: 'emit-change-complete', open: false }]);
	});
});

describe('a hold names the close it belongs to', () => {
	const reopen: BrnPopoverEvent = { type: 'program-open', trigger: null };

	it('numbers each close, so the first close is close 1 and the next is close 2', () => {
		const { steps } = run(plain, [escape, exitFinished, reopen, escape], openPlain);
		expect(steps[0]?.state).toMatchObject({ kind: 'closing', close: 1, exit: 'unmount' });
		expect(steps[2]?.state).toMatchObject({ kind: 'open', closes: 1 });
		expect(steps[3]?.state).toMatchObject({ kind: 'closing', close: 2, exit: 'unmount' });
	});

	it('ignores a hold for an earlier close, so the running close still unmounts', () => {
		const stale: BrnPopoverEvent = { type: 'hold', close: 1 };
		const { state, steps } = run(plain, [escape, exitFinished, reopen, escape, stale, exitFinished], openPlain);
		expect(steps[4]?.state).toBe(steps[3]?.state);
		expect(state).toMatchObject({ kind: 'closed', kept: false });
	});

	it('holds a requested close that the hold names, before the parent closes it', () => {
		const { state } = run(controlled, [escape, { type: 'hold', close: 1 }, closeInput], openControlled);
		expect(state).toMatchObject({ kind: 'closing', close: 1, exit: 'hold' });
	});

	it('ignores a hold for a close that has not been asked for yet', () => {
		const { state } = run(controlled, [{ type: 'hold', close: 1 }, escape, closeInput], openControlled);
		expect(state).toMatchObject({ kind: 'closing', close: 1, exit: 'unmount' });
	});

	it.each([
		{ name: 'an uncontrolled', context: plain, from: openPlain, then: [escape] },
		{ name: 'a controlled', context: controlled, from: openControlled, then: [escape, closeInput] },
	])('uses up the number of $name close it refuses, so a hold for it cannot hold the next close', (row) => {
		const refusedState = { ...row.from, closes: 1 };
		expect(nextBrnPopoverState(row.from, escape, row.context)).toMatchObject({
			request: { open: false, reason: 'escape-key' },
			refused: { kind: 'step', state: refusedState, commands: [] },
		});
		const { state } = run(row.context, [{ type: 'hold', close: 1 }, ...row.then], refusedState);
		expect(state).toMatchObject({ kind: 'closing', close: 2, exit: 'unmount' });
	});

	it('unmounts a held popup when code asks, and reports the close complete', () => {
		const { state, steps } = run(
			plain,
			[escape, { type: 'hold', close: 1 }, exitFinished, { type: 'program-unmount' }],
			openPlain,
		);
		expect(state).toMatchObject({ kind: 'closed', kept: false, closes: 1 });
		expect(steps[3]?.commands).toContainEqual({ type: 'unmount-view' });
		expect(completions(steps)).toEqual([{ type: 'emit-change-complete', open: false }]);
	});
});
