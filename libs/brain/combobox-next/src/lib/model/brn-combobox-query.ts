import type { BrnFilterResult } from '@spartan-ng/brain/filter-next';
import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import type {
	BrnComboboxContext,
	BrnComboboxEntry,
	BrnComboboxInputMode,
	BrnComboboxKey,
	BrnComboboxLive,
	BrnComboboxState,
} from './brn-combobox-model';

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

export function brnComboboxTypedQuery<Key, Value>(
	value: BrnSelectedValue<Value>,
	inputValue: string,
	mode: BrnComboboxInputMode,
	context: BrnComboboxContext<Key, Value>,
): string {
	const query = context.normalizeQuery(inputValue);
	switch (mode) {
		case 'user-query': {
			return query;
		}
		case 'mirrors-label':
		case 'seeded':
		case 'hidden-in-popup': {
			const label = context.normalizeQuery(brnComboboxLabelOf(value, context));
			return label !== '' && context.textEquals(label, query) ? '' : query;
		}
	}
}

export function brnComboboxFilterQuery<Key, Value>(
	state: BrnComboboxLive<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): string {
	switch (state.kind) {
		case 'closed':
		case 'open': {
			return brnComboboxTypedQuery(state.value, state.inputValue, state.inputMode, context);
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

export function brnComboboxRenderedOf<Key, Value>(
	state: BrnComboboxLive<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): readonly BrnComboboxEntry<Key, Value>[] {
	return brnComboboxRendered(state.entries, brnComboboxMatched(state, context), context.limit);
}

export function brnComboboxVisibleEntries<Key, Value>(
	state: BrnComboboxState<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): readonly BrnComboboxEntry<Key, Value>[] {
	switch (state.kind) {
		case 'closed':
		case 'open':
		case 'closing': {
			return brnComboboxRenderedOf(state, context);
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

export function brnComboboxAutoHighlights<Key, Value>(query: string, context: BrnComboboxContext<Key, Value>): boolean {
	switch (context.autoHighlight) {
		case 'off': {
			return false;
		}
		case 'when-filtered': {
			return query !== '';
		}
		case 'always': {
			return true;
		}
	}
}

export function brnComboboxClearCloses<Key, Value>(
	state: BrnComboboxLive<Key, Value>,
	value: string,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	return value === '' && !context.openOnInputClick && state.inputPlacement !== 'in-popup';
}

export function brnComboboxKeyOf(key: string): BrnComboboxKey {
	switch (key) {
		case 'ArrowDown': {
			return 'arrow-down';
		}
		case 'ArrowUp': {
			return 'arrow-up';
		}
		case 'Enter': {
			return 'enter';
		}
		case ' ': {
			return 'space';
		}
		case 'Escape': {
			return 'escape';
		}
		case 'Home': {
			return 'home';
		}
		case 'End': {
			return 'end';
		}
		case 'Backspace': {
			return 'backspace';
		}
	}
	return 'other';
}
