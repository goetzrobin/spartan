import { describe, expect, it } from 'vitest';
import type { BrnComboboxOpen } from './brn-combobox-model';
import { brnComboboxPickOutcome } from './brn-combobox-selection';
import {
	CONTEXT,
	type Context,
	type Key,
	type State,
	type Value,
	after,
	multiple,
	opened,
	single,
} from './brn-combobox-table-fixture.test';

function open(state: State): BrnComboboxOpen<Key, Value> {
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
		const context = { ...CONTEXT, inputInsidePopup: true };
		expect(brnComboboxPickOutcome(open(typed(opened(multiple(), context), context)), context)).toBe('clear-query');
	});
});
