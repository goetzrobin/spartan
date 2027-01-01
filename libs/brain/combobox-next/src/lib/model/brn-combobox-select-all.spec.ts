import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import { describe, expect, it } from 'vitest';
import { brnComboboxItemSelected, brnComboboxListEmpty } from './brn-combobox-derived';
import { brnComboboxVisibleEntries } from './brn-combobox-query';
import { brnComboboxSelectAllState } from './brn-combobox-select-all';
import {
	CONTEXT,
	type Entry,
	type Event,
	type State,
	after,
	entry,
	listed,
	multiple,
	single,
	step,
} from './brn-combobox-table-fixture.test';

const ALL: Entry = {
	key: 'all',
	value: '',
	label: 'Select all',
	disabled: false,
	group: null,
	role: { kind: 'select-all', includes: () => true },
};
const BERRIES: Entry = {
	...ALL,
	key: 'berries',
	role: { kind: 'select-all', includes: (value) => value.endsWith('rry') },
};
const ITEMS: readonly Entry[] = [
	entry('a', 'Apple'),
	entry('b', 'Blueberry'),
	entry('c', 'Cherry'),
	entry('d', 'Dewberry', true),
];
const pressOf = (key: string): Event => ({ type: 'item-pressed', key, cause: 'click' });
const PRESS = pressOf('all');
const OPENED: Event = { type: 'popup-opened', modality: 'pointer' };

function open(value: BrnSelectedValue<string>, rows: readonly Entry[] = [ALL, BERRIES, ...ITEMS]): State {
	return after(listed(value, {}, rows), [OPENED]);
}

function typed(state: State, text: string): State {
	return after(state, [{ type: 'input-edited', value: text, typed: true, composing: false, cause: 'input' }]);
}

function proposed(state: State, key = 'all'): readonly unknown[] {
	return step(state, pressOf(key)).commands.flatMap((command) =>
		command.type === 'propose-value' ? [command.value] : [],
	);
}

describe('select all: item-pressed on a select-all entry', () => {
	it.each([
		['multiple, none chosen', multiple(), [multiple('Apple', 'Blueberry', 'Cherry')]],
		['multiple, some chosen', multiple('Cherry'), [multiple('Cherry', 'Apple', 'Blueberry')]],
		['multiple, all chosen', multiple('Kiwi', 'Apple', 'Blueberry', 'Cherry'), [multiple('Kiwi')]],
		['multiple, a disabled item chosen', multiple('Dewberry'), [multiple('Dewberry', 'Apple', 'Blueberry', 'Cherry')]],
	])('%s', (_, value, expected) => {
		expect(proposed(open(value))).toEqual(expected);
	});

	it('takes only the values its predicate includes', () => {
		expect(proposed(open(multiple('Apple')), 'berries')).toEqual([multiple('Apple', 'Blueberry', 'Cherry')]);
	});

	it('takes only the items the filter text leaves', () => {
		expect(proposed(typed(open(multiple()), 'berry'))).toEqual([multiple('Blueberry')]);
	});

	it.each([
		['single', open(single(null))],
		['multiple with no item', open(multiple(), [ALL])],
		['multiple with only disabled items', open(multiple(), [ALL, entry('d', 'Dewberry', true)])],
	])('changes nothing and asks for no close: %s', (_, state) => {
		const next = step(state, PRESS);
		expect(next.state).toBe(state);
		expect(next.commands).toEqual([]);
		expect(next.result.request.kind).not.toBe('item-press-close');
	});
});

describe('select all: derived state', () => {
	it.each([
		['unchecked', multiple()],
		['mixed', multiple('Apple')],
		['checked', multiple('Apple', 'Blueberry', 'Cherry')],
		['checked', multiple('Kiwi', 'Apple', 'Blueberry', 'Cherry')],
	])('%s for %j', (expected, value) => {
		expect(brnComboboxSelectAllState(open(value), 'all', CONTEXT)).toBe(expected);
	});

	it('is unchecked in a single combobox, with an empty scope, and for an item key', () => {
		expect(brnComboboxSelectAllState(open(single('Apple')), 'all', CONTEXT)).toBe('unchecked');
		expect(brnComboboxSelectAllState(open(multiple(), [ALL]), 'all', CONTEXT)).toBe('unchecked');
		expect(brnComboboxSelectAllState(open(multiple('Apple')), 'a', CONTEXT)).toBe('unchecked');
	});

	it('is never a selected item', () => {
		expect(brnComboboxItemSelected(open(multiple('')), 'all', CONTEXT)).toBe(false);
	});
});

describe('select all: shown rows and the empty list', () => {
	const keys = (state: State) => brnComboboxVisibleEntries(state, CONTEXT).map((row) => row.key);

	it.each([
		['no filter text', open(multiple()), ['all', 'berries', 'a', 'b', 'c', 'd'], false],
		['no filter text, no item', open(multiple(), [ALL]), ['all'], true],
		['a filter text some items match', typed(open(multiple()), 'app'), ['all', 'berries', 'a'], false],
		['a filter text no item matches', typed(open(multiple()), 'zzz'), [], true],
		['a filter text that matches only the row label', typed(open(multiple()), 'select'), [], true],
	])('%s', (_, state, shown, empty) => {
		expect(keys(state)).toEqual(shown);
		expect(brnComboboxListEmpty(state, CONTEXT)).toBe(empty);
	});
});
