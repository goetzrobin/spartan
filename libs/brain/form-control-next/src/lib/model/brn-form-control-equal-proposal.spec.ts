import { describe, expect, test } from 'vitest';
import type { BrnFormControlContext } from './brn-form-control-model';
import { nextBrnFormControlState } from './brn-form-control-steps';
import { announcingEqual, context, ready } from './brn-form-control-table-fixture.test';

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
	return nextBrnFormControlState(queued.state, { type: 'change-governed', id: 1, taken: false }, under);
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
