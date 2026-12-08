import { describe, expect, test } from 'vitest';
import type { BrnFormControlContext } from './brn-form-control-model';
import { nextBrnFormControlState } from './brn-form-control-steps';
import { CHANGE_LISTENER, context, ready, type TestState } from './brn-form-control-table-fixture.test';
import { brnGovernedDisabled, brnGovernedValue } from './brn-form-control-views';

function governed(value: boolean, disabled = false, locked = false): BrnFormControlContext<boolean> {
	return { ...context, governed: { value, disabled, locked } };
}

function proposedOn(state: TestState, value: boolean, with_: BrnFormControlContext<boolean>) {
	return nextBrnFormControlState(state, { type: 'change-proposed', value, cause: 'click' }, with_);
}

describe('a governed control', () => {
	test('announces a change to its own listeners, then hands it to the governor without taking it', () => {
		const proposed = proposedOn(ready, true, governed(false));
		expect(proposed.commands).toEqual([{ type: 'announce-change', id: 1, value: true, cause: 'click' }]);
		const announced = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, governed(false));
		expect(announced.state).toMatchObject({ value: false, pending: { kind: 'none' } });
		expect(announced.commands).toEqual([
			{ type: 'emit-change', value: true },
			{ type: 'govern-change', value: true, cause: 'click' },
		]);
	});

	test('a canceled change never reaches the governor', () => {
		const proposed = proposedOn(ready, true, governed(false));
		const canceled = nextBrnFormControlState(proposed.state, { type: 'change-canceled', id: 1 }, governed(false));
		expect(canceled.commands).toEqual([]);
		const announced = nextBrnFormControlState(canceled.state, { type: 'change-announced', id: 1 }, governed(false));
		expect(announced.commands).toEqual([]);
		expect(announced.result.decision).toBe('ignored');
	});

	test('the value of the governor decides what a change is, not the value the control holds', () => {
		expect(proposedOn(ready, true, governed(true)).result.decision).toBe('ignored');
		expect(proposedOn({ ...ready, value: true }, true, governed(false)).result.decision).toBe('accepted');
		expect(proposedOn(ready, false, governed(true)).commands).toEqual([
			{ type: 'announce-change', id: 1, value: false, cause: 'click' },
		]);
	});

	test('a disabled governor locks the control', () => {
		const step = proposedOn(ready, true, governed(false, true));
		expect(step.result.decision).toBe('ignored');
		expect(step.commands).toEqual([]);
	});

	test('a governor that locks the value takes no proposal, and the control is not disabled by it', () => {
		const step = proposedOn(ready, true, governed(false, false, true));
		expect(step.result.decision).toBe('ignored');
		expect(step.commands).toEqual([]);
		expect(brnGovernedDisabled(false, { value: false, disabled: false, locked: true })).toBe(false);
	});

	test('the form of the control is not told: the value belongs to the governor', () => {
		const bound: TestState = { ...ready, owner: { kind: 'form', listener: CHANGE_LISTENER, touchListener: null } };
		const proposed = proposedOn(bound, true, governed(false));
		const announced = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, governed(false));
		expect(announced.commands.map((command) => command.type)).toEqual(['emit-change', 'govern-change']);
	});

	test('a proposal queued during the announcement is dropped when it asks for the value just handed over', () => {
		const first = proposedOn(ready, true, governed(false));
		const second = proposedOn(first.state, true, governed(false));
		const ended = nextBrnFormControlState(second.state, { type: 'change-announced', id: 1 }, governed(false));
		expect(ended.state).toMatchObject({ pending: { kind: 'none' } });
		expect(ended.commands.map((command) => command.type)).toEqual(['emit-change', 'govern-change']);
	});

	test('a queued proposal for the other value is announced after the hand over', () => {
		const first = proposedOn(ready, true, governed(false));
		const second = proposedOn(first.state, false, governed(false));
		const ended = nextBrnFormControlState(second.state, { type: 'change-announced', id: 1 }, governed(false));
		expect(ended.commands).toEqual([
			{ type: 'emit-change', value: true },
			{ type: 'govern-change', value: true, cause: 'click' },
			{ type: 'announce-change', id: 2, value: false, cause: 'click' },
		]);
	});

	test('the views read the governor', () => {
		expect(brnGovernedValue(false, null)).toBe(false);
		expect(brnGovernedValue(false, { value: true, disabled: false, locked: false })).toBe(true);
		expect(brnGovernedDisabled(false, null)).toBe(false);
		expect(brnGovernedDisabled(true, null)).toBe(true);
		expect(brnGovernedDisabled(false, { value: false, disabled: true, locked: false })).toBe(true);
		expect(brnGovernedDisabled(true, { value: false, disabled: false, locked: false })).toBe(true);
	});
});
