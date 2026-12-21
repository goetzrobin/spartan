import { describe, expect, it } from 'vitest';
import type { BrnComboboxOpen } from './brn-combobox-model';
import { brnComboboxPickOutcome } from './brn-combobox-selection';
import {
	after,
	CONTEXT,
	describeCommand,
	IN_POPUP,
	multiple,
	opened,
	single,
	step,
	type Cause,
	type Context,
	type Key,
	type State,
	type Value,
} from './brn-combobox-table-fixture.test';

function open(state: State): BrnComboboxOpen<Key, Value, Cause> {
	if (state.kind !== 'open') throw new Error('expected an open state');
	return state;
}

function typed(state: State, context: Partial<Context> = {}): State {
	return after(state, [{ type: 'input-value-changed', value: 'an', reason: 'input-change', typed: true }], context);
}

describe('combobox pick outcome', () => {
	it('closes after a single pick, with or without a query', () => {
		expect(brnComboboxPickOutcome(open(opened(single(null))), CONTEXT)).toBe('close');
		expect(brnComboboxPickOutcome(open(typed(opened(single(null)))), CONTEXT)).toBe('close');
	});

	it('keeps a multiple combobox open after a pick without a query', () => {
		expect(brnComboboxPickOutcome(open(opened(multiple())), CONTEXT)).toBe('keep');
	});

	it('closes a multiple combobox after a pick with a query when the input is outside the popup', () => {
		expect(brnComboboxPickOutcome(open(typed(opened(multiple()))), CONTEXT)).toBe('close');
	});

	it('clears the query of a multiple combobox after a pick when the input is inside the popup', () => {
		expect(brnComboboxPickOutcome(open(typed(after(opened(multiple()), [IN_POPUP]))), CONTEXT)).toBe('clear-query');
	});
});

describe('combobox pick outcome carried in pending', () => {
	it('stores the outcome decided at the press in the pending proposal', () => {
		const picked = after(opened(multiple()), [IN_POPUP, { type: 'item-pressed', key: 'b', cause: 'click' }]);
		expect(picked.kind !== 'destroyed' && picked.pending).toEqual({
			kind: 'proposed',
			proposal: { reason: 'item-press', outcome: 'keep' },
			value: multiple('Banana'),
		});
	});

	it('commits with the outcome of the press, not with a query typed while the pick was pending', () => {
		const picked = after(opened(multiple()), [
			IN_POPUP,
			{ type: 'item-pressed', key: 'b', cause: 'click' },
			{ type: 'input-value-changed', value: 'a', reason: 'input-change', typed: true },
		]);
		const committed = step(picked, { type: 'value-settled', taken: true });
		expect(committed.commands.map(describeCommand)).not.toContain('input "" input-clear');
		expect(committed.state.kind !== 'destroyed' && committed.state.inputValue).toBe('a');
	});
});
