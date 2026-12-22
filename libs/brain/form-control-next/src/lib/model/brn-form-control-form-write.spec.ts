import { describe, expect, test } from 'vitest';
import { nextBrnFormControlState } from './brn-form-control-steps';
import { configuring, context, ready } from './brn-form-control-table-fixture.test';

describe('the first value a form writes', () => {
	test('is relayed once, also when it equals the value the control holds', () => {
		const first = nextBrnFormControlState(ready, { type: 'form-value-written', value: false }, context);
		expect(first.state).toMatchObject({ formWrite: { kind: 'seen' }, value: false });
		expect(first.commands).toEqual([{ type: 'relay-form-written', value: false }]);
	});

	test('is relayed while the control is still configuring', () => {
		const first = nextBrnFormControlState(configuring, { type: 'form-value-written', value: true }, context);
		expect(first.state).toMatchObject({ formWrite: { kind: 'seen' }, value: true });
		expect(first.commands).toContainEqual({ type: 'relay-form-written', value: true });
	});

	test('is not relayed again by a later write', () => {
		const first = nextBrnFormControlState(ready, { type: 'form-value-written', value: false }, context);
		const second = nextBrnFormControlState(first.state, { type: 'form-value-written', value: true }, context);
		expect(second.commands.filter((command) => command.type === 'relay-form-written')).toEqual([]);
		expect(second.commands).toContainEqual({ type: 'relay-value', value: true, source: 'written' });
	});
});

describe('the source of a relayed value', () => {
	test('is proposed for a change the control announced', () => {
		const proposed = nextBrnFormControlState(
			ready,
			{ type: 'change-proposed', value: true, reason: 'none', cause: 'click', settle: null },
			context,
		);
		const announced = nextBrnFormControlState(proposed.state, { type: 'change-announced', id: 1 }, context);
		expect(announced.commands).toContainEqual({ type: 'relay-value', value: true, source: 'proposed' });
	});

	test('is written for a value set by the program', () => {
		const set = nextBrnFormControlState(ready, { type: 'program-value-set', value: true }, context);
		expect(set.commands).toContainEqual({ type: 'relay-value', value: true, source: 'written' });
	});
});
