import { describe, expect, test } from 'vitest';
import type { BrnFormControlContext } from './brn-form-control-model';
import { nextBrnFormControlState } from './brn-form-control-steps';
import {
	announcingEqual,
	asked,
	CHANGE_LISTENER,
	context,
	ready,
	reportedAfter,
} from './brn-form-control-table-fixture.test';

function drained(under: BrnFormControlContext<boolean>) {
	const proposal = { type: 'change-proposed', value: true, reason: 'none', cause: 'click', settle: null } as const;
	const first = nextBrnFormControlState(ready, proposal, under);
	const queued = nextBrnFormControlState(first.state, proposal, under);
	const id = first.state.kind === 'ready' && first.state.pending.kind === 'announcing' ? first.state.pending.id : -1;
	return nextBrnFormControlState(queued.state, { type: 'change-announced', id }, under);
}

function canceled(under: BrnFormControlContext<boolean>) {
	const first = nextBrnFormControlState(
		ready,
		{ type: 'change-proposed', value: true, reason: 'none', cause: 'click', settle: null },
		under,
	);
	const queued = nextBrnFormControlState(
		first.state,
		{ type: 'change-proposed', value: false, reason: 'none', cause: 'click', settle: null },
		under,
	);
	return nextBrnFormControlState(queued.state, { type: 'change-canceled', id: 1 }, under);
}

function governedBy(equalProposal: BrnFormControlContext<boolean>['equalProposal']): BrnFormControlContext<boolean> {
	return { ...context, equalProposal, governance: { kind: 'governed', value: false, locked: false } };
}

function governedDrain(under: BrnFormControlContext<boolean>) {
	const proposal = { type: 'change-proposed', value: false, reason: 'none', cause: 'click', settle: null } as const;
	const first = nextBrnFormControlState(
		ready,
		{ type: 'change-proposed', value: true, reason: 'none', cause: 'click', settle: null },
		under,
	);
	const announced = nextBrnFormControlState(first.state, { type: 'change-announced', id: 1 }, under);
	const queued = nextBrnFormControlState(announced.state, proposal, under);
	return nextBrnFormControlState(queued.state, { type: 'change-governed', id: 1, outcome: 'refused' }, under);
}

describe('an equal proposal', () => {
	test('a queued proposal equal to the settled value is dropped when equal proposals are refused', () => {
		const step = drained(context);
		expect(step.state).toMatchObject({ value: true, pending: { kind: 'none' } });
		expect(step.commands.filter((command) => command.type === 'announce-change')).toEqual([]);
	});

	test('a queued proposal equal to the settled value is announced when equal proposals are announced', () => {
		const step = drained(announcingEqual);
		expect(step.state).toMatchObject({ value: true, pending: { kind: 'announcing', value: true } });
		expect(step.commands).toContainEqual(expect.objectContaining({ type: 'announce-change', value: true }));
	});

	const reportingEqual: BrnFormControlContext<boolean> = { ...context, equalProposal: 'reported' };
	const bound = { ...ready, owner: { kind: 'form', listener: CHANGE_LISTENER, touchListener: null } } as const;
	const given = { ...ready, owner: { kind: 'input', answer: { kind: 'settled' } } } as const;
	const same = { type: 'change-proposed', value: false, reason: 'none', cause: 'click', settle: asked } as const;
	const other = { ...same, value: true } as const;

	function drainedAfter(start: typeof bound | typeof given, under: BrnFormControlContext<boolean>) {
		const first = nextBrnFormControlState(start, other, reportingEqual);
		const back = nextBrnFormControlState(first.state, same, reportingEqual);
		const queued = nextBrnFormControlState(back.state, other, reportingEqual);
		return nextBrnFormControlState(queued.state, { type: 'change-announced', id: 1 }, under);
	}

	test('a queued proposal equal to the settled value is reported when equal proposals are reported', () => {
		const first = nextBrnFormControlState(bound, other, reportingEqual);
		const queued = nextBrnFormControlState(first.state, other, reportingEqual);
		const step = reportedAfter(queued.state, { type: 'change-announced', id: 1 }, reportingEqual);
		expect(step.state).toMatchObject({ value: true, pending: { kind: 'none' } });
		expect(step.commands.map(({ type }) => type)).toEqual([
			'report-change',
			'emit-change',
			'settle-proposal',
			'relay-value',
			'await-field-render',
			'report-change',
			'settle-proposal',
		]);
	});

	test('a queued proposal is compared with the change just announced, even while the owner has not taken it', () => {
		const step = drainedAfter(given, reportingEqual);
		expect(step.commands.filter(({ type }) => type === 'announce-change')).toEqual([
			{ type: 'announce-change', id: 2, value: false, reason: 'none', cause: 'click' },
		]);
		expect(step.state).toMatchObject({ pending: { kind: 'announcing', queued: [{ value: true }] } });
	});

	test('a proposal back to the old value is announced while the owner has not applied the change', () => {
		const first = nextBrnFormControlState(given, other, reportingEqual);
		const emitted = nextBrnFormControlState(first.state, { type: 'change-announced', id: 1 }, reportingEqual);
		expect(emitted.commands).toEqual([
			{ type: 'await-owner-render', id: 1 },
			{ type: 'emit-change', value: true },
			{ type: 'settle-proposal', settle: asked, outcome: 'emitted' },
		]);
		const back = nextBrnFormControlState(emitted.state, same, reportingEqual);
		expect(back.commands).toEqual([{ type: 'announce-change', id: 2, value: false, reason: 'none', cause: 'click' }]);
		const again = nextBrnFormControlState(emitted.state, other, reportingEqual);
		expect(again.commands).toEqual([{ type: 'settle-proposal', settle: asked, outcome: 'repeated' }]);
	});

	test('a cancel in the queue keeps the comparison with the change that was emitted', () => {
		const first = nextBrnFormControlState(given, other, reportingEqual);
		const second = nextBrnFormControlState(first.state, same, reportingEqual);
		const third = nextBrnFormControlState(second.state, same, reportingEqual);
		const emitted = nextBrnFormControlState(third.state, { type: 'change-announced', id: 1 }, reportingEqual);
		const canceled = nextBrnFormControlState(emitted.state, { type: 'change-canceled', id: 2 }, reportingEqual);
		expect(canceled.commands).toEqual([
			{ type: 'settle-proposal', settle: asked, outcome: 'refused' },
			{ type: 'announce-change', id: 3, value: false, reason: 'none', cause: 'click' },
		]);
	});

	test('a value the owner gives, and the render after the change, end the wait', () => {
		const first = nextBrnFormControlState(given, other, reportingEqual);
		const emitted = nextBrnFormControlState(first.state, { type: 'change-announced', id: 1 }, reportingEqual);
		for (const answer of [
			{ type: 'value-input-changed', value: false },
			{ type: 'value-input-changed', value: true },
			{ type: 'form-value-written', value: false },
			{ type: 'program-value-set', value: false },
			{ type: 'owner-render-passed', id: 1 },
		] as const) {
			const answered = nextBrnFormControlState(emitted.state, answer, reportingEqual);
			expect(answered.state).toMatchObject({ owner: { kind: 'input', answer: { kind: 'settled' } } });
		}
	});

	test('every change that is not answered waits for its own render', () => {
		const once = nextBrnFormControlState(given, other, reportingEqual);
		const emitted = nextBrnFormControlState(once.state, { type: 'change-announced', id: 1 }, reportingEqual);
		const answered = nextBrnFormControlState(emitted.state, { type: 'value-input-changed', value: true }, context);
		const next = nextBrnFormControlState(answered.state, same, reportingEqual);
		const second = nextBrnFormControlState(next.state, { type: 'change-announced', id: 2 }, reportingEqual);
		expect(second.commands).toContainEqual({ type: 'await-owner-render', id: 2 });
		const late = nextBrnFormControlState(second.state, { type: 'owner-render-passed', id: 1 }, reportingEqual);
		expect(late.state).toBe(second.state);
		expect(late.result.decision).toBe('ignored');
		const own = nextBrnFormControlState(second.state, { type: 'owner-render-passed', id: 2 }, reportingEqual);
		expect(own.state).toMatchObject({ owner: { kind: 'input', answer: { kind: 'settled' } } });
	});

	test('a way back to the value the owner gives ends the wait', () => {
		const first = nextBrnFormControlState(given, other, reportingEqual);
		const emitted = nextBrnFormControlState(first.state, { type: 'change-announced', id: 1 }, reportingEqual);
		const back = nextBrnFormControlState(emitted.state, same, reportingEqual);
		const step = nextBrnFormControlState(back.state, { type: 'change-announced', id: 2 }, reportingEqual);
		expect(step.commands).toEqual([
			{ type: 'emit-change', value: false },
			{ type: 'settle-proposal', settle: asked, outcome: 'emitted' },
		]);
		expect(step.state).toMatchObject({ owner: { kind: 'input', answer: { kind: 'settled' } } });
	});

	test('a repeated change settles as repeated, without a second announcement, when equal proposals are refused', () => {
		const first = nextBrnFormControlState(given, other, context);
		const emitted = nextBrnFormControlState(first.state, { type: 'change-announced', id: 1 }, context);
		const again = nextBrnFormControlState(emitted.state, other, context);
		expect(again.commands).toEqual([{ type: 'settle-proposal', settle: asked, outcome: 'repeated' }]);
		expect(again.result.decision).toBe('accepted');
	});

	test('a governed control keeps no answer of its own: its governor compares the change', () => {
		const under = governedBy('refused');
		const first = nextBrnFormControlState(ready, other, under);
		const asking = nextBrnFormControlState(first.state, { type: 'change-announced', id: 1 }, under);
		const taken = nextBrnFormControlState(asking.state, { type: 'change-governed', id: 1, outcome: 'emitted' }, under);
		expect(taken.state).toMatchObject({ owner: { kind: 'self' } });
		const again = nextBrnFormControlState(taken.state, other, under);
		expect(again.commands).toEqual([{ type: 'announce-change', id: 2, value: true, reason: 'none', cause: 'click' }]);
	});

	test('a queued proposal gets the answer that holds when the queue is worked off', () => {
		const first = nextBrnFormControlState(bound, other, reportingEqual);
		const queued = nextBrnFormControlState(first.state, other, reportingEqual);
		const announce = { type: 'change-announced', id: 1 } as const;
		const step = reportedAfter(queued.state, announce, announcingEqual);
		expect(step.commands).toContainEqual(expect.objectContaining({ type: 'announce-change', id: 2, value: true }));
	});

	test('a governed queue is compared with the value its governor gives', () => {
		const governance = { kind: 'governed', value: false, locked: false } as const;
		const under = { ...reportingEqual, governance };
		const applied = { ...reportingEqual, governance: { ...governance, value: true } };
		const first = nextBrnFormControlState(bound, other, under);
		const queued = nextBrnFormControlState(first.state, other, under);
		const asking = nextBrnFormControlState(queued.state, { type: 'change-announced', id: 1 }, under);
		const governed = { type: 'change-governed', id: 1, outcome: 'emitted' } as const;
		expect(reportedAfter(asking.state, governed, applied).commands.map(({ type }) => type)).toEqual([
			'report-change',
			'emit-change',
			'settle-proposal',
			'report-change',
			'settle-proposal',
		]);
		for (const outcome of ['emitted', 'refused'] as const) {
			const step = reportedAfter(asking.state, { ...governed, outcome }, under);
			expect(step.commands).toContainEqual(expect.objectContaining({ type: 'announce-change', id: 2, value: true }));
		}
	});

	test('a reported proposal does not touch the control', () => {
		const step = reportedAfter(bound, same, { ...reportingEqual, touchesOnChange: true });
		expect(step.state).toEqual({ ...bound, proposals: 1 });
	});

	test('a queue answers its equal proposals before it announces the next different one', () => {
		const first = nextBrnFormControlState(bound, other, reportingEqual);
		const second = nextBrnFormControlState(first.state, same, reportingEqual);
		const third = nextBrnFormControlState(second.state, other, reportingEqual);
		const step = reportedAfter(third.state, { type: 'change-canceled', id: 1 }, reportingEqual);
		expect(step.commands).toEqual([
			{ type: 'settle-proposal', settle: asked, outcome: 'refused' },
			{ type: 'report-change', id: 2, listener: CHANGE_LISTENER, value: false },
			{ type: 'settle-proposal', settle: asked, outcome: 'equal' },
			{ type: 'announce-change', id: 3, value: true, reason: 'none', cause: 'click' },
		]);
	});

	test('a locked control refuses an equal proposal instead of reporting it', () => {
		const step = nextBrnFormControlState({ ...bound, readonly: true }, same, reportingEqual);
		expect(step.commands).toEqual([{ type: 'settle-proposal', settle: asked, outcome: 'refused' }]);
		expect(step.result.decision).toBe('ignored');
	});

	test('a governed control reports an equal proposal without asking its governor', () => {
		const governance = { kind: 'governed', value: false, locked: false } as const;
		const step = reportedAfter(bound, same, { ...reportingEqual, governance });
		expect(step.state).toEqual({ ...bound, proposals: 1 });
		expect(step.commands).toEqual([
			{ type: 'report-change', id: 1, listener: CHANGE_LISTENER, value: false },
			{ type: 'settle-proposal', settle: asked, outcome: 'equal' },
		]);
	});

	test('a queued proposal equal to the value left by a canceled change is dropped when refused', () => {
		const step = canceled(context);
		expect(step.state).toMatchObject({ value: false, pending: { kind: 'none' } });
		expect(step.commands.filter((command) => command.type === 'announce-change')).toEqual([]);
	});

	test('a queued proposal equal to the value left by a canceled change is announced when announced', () => {
		const step = canceled(announcingEqual);
		expect(step.state).toMatchObject({ value: false, pending: { kind: 'announcing', value: false } });
		expect(step.commands).toContainEqual(expect.objectContaining({ type: 'announce-change', value: false }));
	});

	test('a queued proposal equal to the value a governor kept is dropped when refused', () => {
		const step = governedDrain(governedBy('refused'));
		expect(step.state).toMatchObject({ pending: { kind: 'none' } });
		expect(step.commands.filter((command) => command.type === 'announce-change')).toEqual([]);
	});

	test('a queued proposal equal to the value a governor kept is announced when announced', () => {
		const step = governedDrain(governedBy('announced'));
		expect(step.state).toMatchObject({ pending: { kind: 'announcing', value: false } });
		expect(step.commands).toContainEqual(expect.objectContaining({ type: 'announce-change', value: false }));
	});
});
