import { describe, expect, it } from 'vitest';
import { nextBrnFieldState } from './brn-field-steps';
import { context, rowOf, SOURCE, starts, type TestEvent, type TestLive } from './brn-field-table-fixture.test';

const LIST: readonly string[] = [];
const over = (state: TestLive): TestLive => ({
	...state,
	seen: null,
	initialValue: { kind: 'captured', value: null },
});
const changed = (value: unknown): TestEvent => ({
	type: 'control-value-changed',
	source: SOURCE,
	value,
	filled: false,
});

function outcome(state: TestLive, event: TestEvent) {
	const { state: next, commands } = nextBrnFieldState(state, event, context);
	if (next.kind === 'destroyed') throw new Error('the field is gone');
	return { row: rowOf(next), seen: next.seen, dirty: next.dirty, commands: commands.map(({ type }) => type) };
}

describe('a value that turns from null into an empty list', () => {
	it.each([
		{ row: 'idle', to: 'idle', commands: ['clear-form-error'] },
		{ row: 'idle/onBlur', to: 'idle/onBlur', commands: ['clear-form-error'] },
		{ row: 'idle/onChange', to: 'idle/onChange', commands: ['clear-form-error', 'read-validity'] },
		{ row: 'idle/onChange/debounced', to: 'debouncing', commands: ['clear-form-error', 'start-timer'] },
		{ row: 'debouncing', to: 'debouncing', commands: ['clear-form-error', 'cancel-timer', 'start-timer'] },
		{ row: 'committing', to: 'committing', commands: ['clear-form-error'] },
	] as const)('is seen in $row, and is no change the user made', ({ row, to, commands }) => {
		expect(outcome(over(starts[row]), changed(LIST))).toEqual({ row: to, seen: LIST, dirty: false, commands });
	});

	it.each(['idle/invalid', 'validating', 'validating/previous', 'validating/deferred'] as const)(
		'is seen in %s and leaves the field clean',
		(row) => {
			const { seen, dirty } = outcome(over(starts[row]), changed(LIST));
			expect({ seen, dirty }).toEqual({ seen: LIST, dirty: false });
		},
	);

	it('is awaited in place of null while the field waits', () => {
		const debouncing = { ...starts.debouncing, seen: null, awaited: null };
		const { state } = nextBrnFieldState(debouncing, changed(LIST), context);
		expect(state).toMatchObject({ kind: 'debouncing', awaited: LIST });
	});

	it('is the same value the other way round, and an equal list is no change at all', () => {
		const listed: TestLive = { ...starts.idle, seen: LIST, initialValue: { kind: 'captured', value: LIST } };
		expect(outcome(listed, changed(null))).toMatchObject({ seen: null, dirty: false });
		expect(nextBrnFieldState(listed, changed([]), context).result.decision).toBe('ignored');
	});

	it('makes a required value count as missing, although the field stays clean, as Base UI does', () => {
		const required = (state: TestLive, value: unknown) => {
			const { state: next } = nextBrnFieldState(state, changed(value), context);
			if (next.kind === 'destroyed') throw new Error('the field is gone');
			return { required: next.required, dirty: next.dirty };
		};
		const listed: TestLive = { ...starts.idle, seen: LIST, initialValue: { kind: 'captured', value: LIST } };
		expect(required(over(starts.idle), LIST)).toEqual({ required: 'enforced', dirty: false });
		expect(required(listed, null)).toEqual({ required: 'enforced', dirty: false });
		expect(required(listed, [])).toEqual({ required: 'suppressed', dirty: false });
	});

	describe('after a blur that saw null', () => {
		const settling: TestLive = { ...starts['idle/settling'], blur: { kind: 'settling', value: null } };
		const commandsFrom = (value: unknown) =>
			outcome({ ...settling, initialValue: { kind: 'captured', value } }, { type: 'render-passed', value: LIST })
				.commands;

		it('is validated, also when the field started with null', () => {
			expect(commandsFrom(['a'])).toContain('read-validity');
			expect(commandsFrom(null)).toContain('read-validity');
		});

		it('limit: is not validated when it is the very list the field started with, as Base UI does for a text', () => {
			expect(commandsFrom([])).toEqual([]);
		});
	});
});
