import { brnCloseNumber } from './brn-popover-close-exit';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverState,
	type BrnPopoverStep,
	toBrnTriggerId,
} from './brn-popover-model';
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
		expect(steps[0]?.state).toMatchObject({ kind: 'closing', closes: 1, allowed: [1], exit: 'unmount' });
		expect(steps[2]?.state).toMatchObject({ kind: 'open', closes: 1 });
		expect(steps[3]?.state).toMatchObject({ kind: 'closing', closes: 2, allowed: [2], exit: 'unmount' });
	});

	it('ignores a hold for an earlier close, so the running close still unmounts', () => {
		const stale: BrnPopoverEvent = { type: 'hold', close: 1 };
		const { state, steps } = run(plain, [escape, exitFinished, reopen, escape, stale, exitFinished], openPlain);
		expect(steps[4]?.state).toBe(steps[3]?.state);
		expect(state).toMatchObject({ kind: 'closed', kept: false });
	});

	it('holds a requested close that the hold names, before the parent closes it', () => {
		const { state } = run(controlled, [escape, { type: 'hold', close: 1 }, closeInput], openControlled);
		expect(state).toMatchObject({ kind: 'closing', closes: 1, allowed: [1], exit: 'hold' });
	});

	it('ignores a hold for a close that has not been asked for yet', () => {
		const { state } = run(controlled, [{ type: 'hold', close: 1 }, escape, closeInput], openControlled);
		expect(state).toMatchObject({ kind: 'closing', closes: 1, allowed: [1], exit: 'unmount' });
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
		expect(state).toMatchObject({ kind: 'closing', closes: 2, allowed: [2], exit: 'unmount' });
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

function refusedState(state: BrnPopoverState, event: BrnPopoverEvent, context: BrnPopoverContext): BrnPopoverState {
	const step = nextBrnPopoverState(state, event, context);
	if (step.request === null) throw new Error(`${event.type} asked for nothing to refuse`);
	switch (step.refused.kind) {
		case 'unchanged': {
			return state;
		}
		case 'step': {
			return step.refused.state;
		}
		case 'not-cancelable': {
			throw new Error(`${event.type} asked for a close that cannot be refused`);
		}
	}
}

function askedNumber(state: BrnPopoverState, event: BrnPopoverEvent, context: BrnPopoverContext): number | null {
	return brnCloseNumber(nextBrnPopoverState(state, event, context).state);
}

describe('a refused close request', () => {
	const outsidePress: BrnPopoverEvent = {
		type: 'outside-press',
		pressed: { kind: 'none' },
		target: 'page',
		moment: 'focus-settled',
	};

	it('keeps the late hold of an earlier allowed close that the parent applies after the refusal', () => {
		const asked = nextBrnPopoverState(openControlled, escape, controlled).state;
		expect(asked).toMatchObject({ closes: 1, closeRequested: { reason: 'escape-key', allowed: [1] } });
		const refused = refusedState(asked, outsidePress, controlled);
		expect(refused).toMatchObject({ closes: 2, closeRequested: { reason: 'escape-key', allowed: [1] } });
		const { state, steps } = run(controlled, [closeInput, hold, exitFinished], refused);
		expect(steps[0]?.state).toMatchObject({ kind: 'closing', reason: 'escape-key', closes: 2, allowed: [1] });
		expect(state).toMatchObject({ kind: 'closing', exit: 'hold' });
		expect(completions(steps)).toEqual([]);
	});

	it('keeps the late hold of the first of two allowed closes that the parent applies as one', () => {
		const { state } = run(controlled, [escape, outsidePress, closeInput, hold], openControlled);
		expect(state).toMatchObject({ kind: 'closing', reason: 'outside-press', allowed: [1, 2], exit: 'hold' });
	});

	const T1 = toBrnTriggerId('t1');
	const press: BrnPopoverEvent = {
		type: 'trigger-press',
		trigger: T1,
		input: 'mouse',
		action: 'activate',
		release: 'consumed',
	};
	const openInput: BrnPopoverEvent = { type: 'open-input', open: true };

	describe.each([
		{ name: 'an uncontrolled', context: { ...plain, ownerRemoved: 'close' }, opens: [press], then: [escape] },
		{
			name: 'a controlled',
			context: { ...controlled, ownerRemoved: 'close' },
			opens: [press, openInput],
			then: [escape, closeInput],
		},
	] satisfies { name: string; context: BrnPopoverContext; opens: BrnPopoverEvent[]; then: BrnPopoverEvent[] }[])(
		'when the owning trigger of $name popover is removed',
		(row) => {
			const removed: BrnPopoverEvent = { type: 'trigger-removed', trigger: T1 };
			const pressed = run(row.context, row.opens, initialBrnPopoverState(false, row.context)).state;

			it('uses up the number of the close it asked for, and stays detached', () => {
				const refused = refusedState(pressed, removed, row.context);
				expect(askedNumber(pressed, removed, row.context)).toBe(1);
				expect(refused).toMatchObject({
					kind: 'open',
					closes: 1,
					closeRequested: null,
					owner: { kind: 'program', trigger: null, removed: T1 },
				});
			});

			it('ignores the late hold of that refused close, so the next close unmounts', () => {
				expect(pressed).toMatchObject({ kind: 'open', owner: { kind: 'trigger', trigger: T1 }, closes: 0 });
				const refused = refusedState(pressed, removed, row.context);
				const late: BrnPopoverEvent = { type: 'hold', close: askedNumber(pressed, removed, row.context) ?? 0 };
				const { state, steps } = run(row.context, [...row.then, late, exitFinished], refused);
				expect(steps[row.then.length - 1]?.state).toMatchObject({ kind: 'closing', closes: 2, allowed: [2] });
				expect(state).toMatchObject({ kind: 'closed', kept: false, closes: 2 });
			});
		},
	);
});
