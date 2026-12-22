import { describe, expect, test } from 'vitest';
import type { BrnFormControlContext } from './brn-form-control-model';
import { nextBrnFormControlState } from './brn-form-control-steps';
import { announcingEqual, asked, CHANGE_LISTENER, context, ready } from './brn-form-control-table-fixture.test';

function drained(under: BrnFormControlContext<boolean>) {
	const proposal = { type: 'change-proposed', value: true, reason: 'none', cause: 'click', settle: null } as const;
	const first = nextBrnFormControlState(ready, proposal, under);
	const queued = nextBrnFormControlState(first.state, proposal, under);
	const id = first.state.kind === 'ready' && first.state.pending.kind === 'announcing' ? first.state.pending.id : -1;
	return nextBrnFormControlState(queued.state, { type: 'change-announced', id }, under);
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
	const given = { ...ready, owner: { kind: 'input' } } as const;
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
		const step = nextBrnFormControlState(queued.state, { type: 'change-announced', id: 1 }, reportingEqual);
		expect(step.state).toMatchObject({ value: true, pending: { kind: 'none' } });
		expect(step.commands.map(({ type }) => type)).toEqual([
			'report-change',
			'emit-change',
			'settle-proposal',
			'report-change',
			'settle-proposal',
			'relay-value',
			'await-field-render',
		]);
	});

	test('a queued proposal is compared with the change just announced, even while the owner has not taken it', () => {
		const step = drainedAfter(given, reportingEqual);
		expect(step.commands.filter(({ type }) => type === 'announce-change')).toEqual([
			{ type: 'announce-change', id: 2, value: false, reason: 'none', cause: 'click' },
		]);
		expect(step.state).toMatchObject({ pending: { kind: 'announcing', queued: [{ value: true }] } });
	});

	test('a proposal made before the owner applied the last change is compared with the value it still gives', () => {
		const first = nextBrnFormControlState(given, other, reportingEqual);
		const emitted = nextBrnFormControlState(first.state, { type: 'change-announced', id: 1 }, reportingEqual);
		expect(emitted.commands).toContainEqual({ type: 'emit-change', value: true });
		expect(emitted.state).toMatchObject({ value: false, pending: { kind: 'none' } });
		const back = nextBrnFormControlState(emitted.state, same, reportingEqual);
		expect(back.commands).toEqual([{ type: 'settle-proposal', settle: asked, taken: true }]);
	});

	test('a queued proposal gets the answer that holds when the queue is worked off', () => {
		const first = nextBrnFormControlState(bound, other, reportingEqual);
		const queued = nextBrnFormControlState(first.state, other, reportingEqual);
		const announce = { type: 'change-announced', id: 1 } as const;
		const step = nextBrnFormControlState(queued.state, announce, announcingEqual);
		expect(step.commands).toContainEqual(expect.objectContaining({ type: 'announce-change', id: 2, value: true }));
	});

	test('a governed queue is compared with the change its governor took', () => {
		const governance = { kind: 'governed', value: false, locked: false } as const;
		const under = { ...reportingEqual, governance };
		const first = nextBrnFormControlState(bound, other, under);
		const queued = nextBrnFormControlState(first.state, other, under);
		const asking = nextBrnFormControlState(queued.state, { type: 'change-announced', id: 1 }, under);
		const taken = nextBrnFormControlState(asking.state, { type: 'change-governed', id: 1, taken: true }, under);
		expect(taken.commands.map(({ type }) => type)).toEqual([
			'report-change',
			'emit-change',
			'settle-proposal',
			'report-change',
			'settle-proposal',
		]);
		const vetoed = nextBrnFormControlState(asking.state, { type: 'change-governed', id: 1, taken: false }, under);
		expect(vetoed.commands).toContainEqual(expect.objectContaining({ type: 'announce-change', id: 2, value: true }));
	});

	test('a reported proposal does not touch the control', () => {
		const step = nextBrnFormControlState(bound, same, { ...reportingEqual, touchesOnChange: true });
		expect(step.state).toBe(bound);
	});

	test('a queue answers its equal proposals before it announces the next different one', () => {
		const first = nextBrnFormControlState(bound, other, reportingEqual);
		const second = nextBrnFormControlState(first.state, same, reportingEqual);
		const third = nextBrnFormControlState(second.state, other, reportingEqual);
		const step = nextBrnFormControlState(third.state, { type: 'change-canceled', id: 1 }, reportingEqual);
		expect(step.commands).toEqual([
			{ type: 'settle-proposal', settle: asked, taken: false },
			{ type: 'report-change', listener: CHANGE_LISTENER, value: false },
			{ type: 'settle-proposal', settle: asked, taken: true },
			{ type: 'announce-change', id: 2, value: true, reason: 'none', cause: 'click' },
		]);
	});

	test('a locked control refuses an equal proposal instead of reporting it', () => {
		const step = nextBrnFormControlState({ ...bound, readonly: true }, same, reportingEqual);
		expect(step.commands).toEqual([{ type: 'settle-proposal', settle: asked, taken: false }]);
		expect(step.result.decision).toBe('ignored');
	});

	test('a governed control reports an equal proposal without asking its governor', () => {
		const governance = { kind: 'governed', value: false, locked: false } as const;
		const step = nextBrnFormControlState(bound, same, { ...reportingEqual, governance });
		expect(step.state).toBe(bound);
		expect(step.commands).toEqual([
			{ type: 'report-change', listener: CHANGE_LISTENER, value: false },
			{ type: 'settle-proposal', settle: asked, taken: true },
		]);
	});
});
