import type { BrnFilterResult } from '@spartan-ng/brain/filter-next';
import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import type { BrnComboboxContext, BrnComboboxEntry, BrnComboboxLive, BrnComboboxState } from './brn-combobox-model';

export function brnComboboxLabelOf<Key, Value>(
	value: BrnSelectedValue<Value>,
	context: BrnComboboxContext<Key, Value>,
): string {
	switch (value.kind) {
		case 'single': {
			return value.value === null ? '' : context.itemToStringLabel(value.value);
		}
		case 'multiple': {
			return '';
		}
	}
}

function sameText(a: string, b: string): boolean {
	return a.length === b.length && a.toLocaleLowerCase() === b.toLocaleLowerCase();
}

export function brnComboboxTypedQuery<Key, Value>(
	value: BrnSelectedValue<Value>,
	inputValue: string,
	queryChanged: boolean,
	context: BrnComboboxContext<Key, Value>,
): string {
	const query = context.normalizeQuery(inputValue);
	if (queryChanged || query === '' || value.kind !== 'single') return query;
	return sameText(context.normalizeQuery(brnComboboxLabelOf(value, context)), query) ? '' : query;
}

export function brnComboboxFilterQuery<Key, Value>(
	state: BrnComboboxLive<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): string {
	switch (state.kind) {
		case 'closed': {
			return brnComboboxTypedQuery(state.value, state.inputValue, false, context);
		}
		case 'open': {
			return brnComboboxTypedQuery(state.value, state.inputValue, state.queryChanged, context);
		}
		case 'closing': {
			return state.closeQuery;
		}
	}
}

export function brnComboboxMatched<Key, Value>(
	state: BrnComboboxLive<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): BrnFilterResult<Key> {
	const query = brnComboboxFilterQuery(state, context);
	return query === '' ? { kind: 'unfiltered' } : context.match(state.entries, query);
}

export function brnComboboxRendered<Key, Value>(
	entries: readonly BrnComboboxEntry<Key, Value>[],
	result: BrnFilterResult<Key>,
	limit: number | null,
): readonly BrnComboboxEntry<Key, Value>[] {
	const capped = (list: readonly BrnComboboxEntry<Key, Value>[]) =>
		limit === null ? list : list.slice(0, Math.max(0, limit));
	switch (result.kind) {
		case 'unfiltered': {
			return capped(entries);
		}
		case 'matched': {
			if (!result.sorted) return capped(entries.filter((entry) => result.keys.includes(entry.key)));
			return capped(result.keys.flatMap((key) => entries.filter((entry) => entry.key === key)));
		}
	}
}

export function brnComboboxVisibleEntries<Key, Value>(
	state: BrnComboboxState<Key, Value>,
	limit: number | null,
): readonly BrnComboboxEntry<Key, Value>[] {
	switch (state.kind) {
		case 'closed':
		case 'open':
		case 'closing': {
			return brnComboboxRendered(state.entries, state.result, limit);
		}
		case 'destroyed': {
			return [];
		}
	}
}

export function brnComboboxValues<Value>(value: BrnSelectedValue<Value>): readonly Value[] {
	switch (value.kind) {
		case 'single': {
			return value.value === null ? [] : [value.value];
		}
		case 'multiple': {
			return value.values;
		}
	}
}

export function brnComboboxSelectedKeys<Key, Value>(
	state: BrnComboboxLive<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): readonly Key[] {
	const chosen = brnComboboxValues(state.value);
	return state.entries
		.filter((entry) => chosen.some((value) => context.isItemEqualToValue(entry.value, value)))
		.map((entry) => entry.key);
}
