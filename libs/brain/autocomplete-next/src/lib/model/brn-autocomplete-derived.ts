import type { BrnFilterGroupKey } from '@spartan-ng/brain/filter-next';
import { brnAutocompleteHighlightOf, brnAutocompleteRenderedOf } from './brn-autocomplete-list';
import type { BrnAutocompleteContext, BrnAutocompleteEntry, BrnAutocompleteState } from './brn-autocomplete-model';

export function brnAutocompleteHighlighted<Key, Value>(state: BrnAutocompleteState<Key, Value>): Key | null {
	const highlight = brnAutocompleteHighlightOf(state);
	return highlight.kind === 'item' ? highlight.key : null;
}

export function brnAutocompletePressing<Key, Value>(state: BrnAutocompleteState<Key, Value>): Key | null {
	return state.kind === 'open' && state.pick.kind === 'clicking' ? state.pick.key : null;
}

export function brnAutocompleteInputValue<Key, Value>(state: BrnAutocompleteState<Key, Value>): string {
	if (state.kind === 'destroyed') return '';
	return state.completion === '' ? state.value : state.completion;
}

export function brnAutocompleteVisibleEntries<Key, Value>(
	state: BrnAutocompleteState<Key, Value>,
	context: BrnAutocompleteContext<Key, Value>,
): readonly BrnAutocompleteEntry<Key, Value>[] {
	return state.kind === 'destroyed' ? [] : brnAutocompleteRenderedOf(state, context);
}

export function brnAutocompleteListEmpty<Key, Value>(
	state: BrnAutocompleteState<Key, Value>,
	context: BrnAutocompleteContext<Key, Value>,
): boolean {
	return state.kind !== 'destroyed' && brnAutocompleteVisibleEntries(state, context).length === 0;
}

export function brnAutocompleteGroupHidden<Key, Value>(
	state: BrnAutocompleteState<Key, Value>,
	group: BrnFilterGroupKey,
	context: BrnAutocompleteContext<Key, Value>,
): boolean {
	if (state.kind === 'destroyed') return false;
	const members = state.entries.filter((entry) => entry.group === group);
	const visible = brnAutocompleteVisibleEntries(state, context);
	return members.length > 0 && !members.some((entry) => visible.includes(entry));
}
