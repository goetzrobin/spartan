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

export function brnComboboxShowsLabel<Key, Value>(
	value: BrnSelectedValue<Value>,
	text: string,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	const label = context.normalizeQuery(brnComboboxLabelOf(value, context));
	return label !== '' && context.textEquals(label, context.normalizeQuery(text));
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
			return brnComboboxShowsLabel(value, inputValue, context) ? '' : query;
		}
	}
}

function closingQuery<Key, Value, Cause>(
	state: Extract<BrnComboboxLive<Key, Value, Cause>, { readonly kind: 'closing' }>,
	context: BrnComboboxContext<Key, Value>,
): string {
	switch (state.text.kind) {
		case 'untouched':
		case 'left': {
			return state.text.query;
		}
		case 'asking': {
			return state.text.left.query;
		}
		case 'released': {
			switch (state.text.query) {
				case 'untouched': {
					return brnComboboxTypedQuery(state.value, state.inputValue, state.inputMode, context);
				}
				case 'changed': {
					return context.normalizeQuery(state.inputValue);
				}
			}
		}
	}
}

export function brnComboboxFilterQuery<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): string {
	switch (state.kind) {
		case 'closed':
		case 'open': {
			return brnComboboxTypedQuery(state.value, state.inputValue, state.inputMode, context);
		}
		case 'closing': {
			return closingQuery(state, context);
		}
	}
}

export function brnComboboxMatched<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnFilterResult<Key> {
	const query = brnComboboxFilterQuery(state, context);
	return query === '' ? { kind: 'unfiltered' } : context.match(state.entries.filter(brnComboboxIsItemEntry), query);
}

export function brnComboboxIsItemEntry<Key, Value>(entry: BrnComboboxEntry<Key, Value>): boolean {
	return entry.role.kind === 'item';
}

export function brnComboboxSelectAllShown<Key>(result: BrnFilterResult<Key>): boolean {
	switch (result.kind) {
		case 'unfiltered': {
			return true;
		}
		case 'matched': {
			return result.keys.length > 0;
		}
	}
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
			const shown = brnComboboxSelectAllShown(result);
			const kept = (entry: BrnComboboxEntry<Key, Value>) =>
				brnComboboxIsItemEntry(entry) ? result.keys.includes(entry.key) : shown;
			if (!result.sorted) return capped(entries.filter(kept));
			const sorted = result.keys.flatMap((key) => entries.filter((entry) => entry.key === key));
			return capped([...entries.filter((entry) => !brnComboboxIsItemEntry(entry) && shown), ...sorted]);
		}
	}
}

export function brnComboboxRenderedOf<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): readonly BrnComboboxEntry<Key, Value>[] {
	return brnComboboxRendered(state.entries, brnComboboxMatched(state, context), context.limit);
}

export function brnComboboxVisibleEntries<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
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

export function brnComboboxSelectedKeys<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): readonly Key[] {
	const chosen = brnComboboxValues(state.value);
	return state.entries
		.filter(
			(entry) =>
				brnComboboxIsItemEntry(entry) && chosen.some((value) => context.isItemEqualToValue(entry.value, value)),
		)
		.map((entry) => entry.key);
}

export function brnComboboxClearCloses<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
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
		case 'PageUp': {
			return 'page-up';
		}
		case 'PageDown': {
			return 'page-down';
		}
		case 'Backspace': {
			return 'backspace';
		}
	}
	return 'other';
}
