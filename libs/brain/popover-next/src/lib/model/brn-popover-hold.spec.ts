import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const plain = brnDefaultContext(false);
const controlled = brnDefaultContext(true);

const escape: BrnPopoverEvent = { type: 'escape-key' };
const hold: BrnPopoverEvent = { type: 'hold' };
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
		expect(steps[1]?.state).toMatchObject({ kind: 'open', closeRequested: { reason: 'escape-key', held: true } });
		expect(state).toMatchObject({ kind: 'closing', reason: 'escape-key', held: true });
		expect(completions(steps)).toEqual([]);
	});

	it('keeps the hold through a second close asked for while the first one waits [conformance-15-17]', () => {
		const { state } = run(controlled, [escape, hold, escape, closeInput, exitFinished], openControlled);
		expect(state).toMatchObject({ kind: 'closing', held: true });
	});

	it('holds a close that started before the hold came, and reports no completion [conformance-27]', () => {
		const { state, steps } = run(controlled, [escape, closeInput, hold, exitFinished], openControlled);
		expect(state).toMatchObject({ kind: 'closing', held: true });
		expect(completions(steps)).toEqual([]);
	});

	it('ignores a hold while open with no close asked for, so a later close unmounts', () => {
		const { state, steps } = run(plain, [hold, escape, exitFinished], openPlain);
		expect(steps[0]?.state).toBe(openPlain);
		expect(state).toMatchObject({ kind: 'closed', kept: false });
		expect(completions(steps)).toEqual([{ type: 'emit-change-complete', open: false }]);
	});

	it('unmounts a held popup on unmount and reports the close complete', () => {
		const { state, steps } = run(plain, [escape, hold, exitFinished, { type: 'unmount' }], openPlain);
		expect(steps[2]?.state).toMatchObject({ kind: 'closing', held: true });
		expect(state).toMatchObject({ kind: 'closed', kept: false });
		expect(steps[3]?.commands).toContainEqual({ type: 'unmount-view' });
		expect(completions(steps)).toEqual([{ type: 'emit-change-complete', open: false }]);
	});
});
