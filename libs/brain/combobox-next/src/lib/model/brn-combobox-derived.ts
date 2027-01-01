import type { BrnFilterGroupKey } from '@spartan-ng/brain/filter-next';
import { brnComboboxHighlightOf } from './brn-combobox-list';
import type { BrnComboboxContext, BrnComboboxState } from './brn-combobox-model';
import { brnComboboxIsItemEntry, brnComboboxSelectedKeys, brnComboboxVisibleEntries } from './brn-combobox-query';
import { brnComboboxValueIsEmpty } from './brn-combobox-selection';

export function brnComboboxHighlighted<Key, Value, Cause>(state: BrnComboboxState<Key, Value, Cause>): Key | null {
	const highlight = brnComboboxHighlightOf(state);
	return highlight.kind === 'item' ? highlight.key : null;
}

export function brnComboboxInputValue<Key, Value, Cause>(state: BrnComboboxState<Key, Value, Cause>): string {
	return state.kind === 'destroyed' ? '' : state.inputValue;
}

export function brnComboboxItemVisible<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
	key: Key,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	return brnComboboxVisibleEntries(state, context).some((entry) => entry.key === key);
}

export function brnComboboxItemSelected<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
	key: Key,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	return state.kind !== 'destroyed' && brnComboboxSelectedKeys(state, context).includes(key);
}

export function brnComboboxListEmpty<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	if (state.kind === 'destroyed') return false;
	const registered = state.list === 'rendered' || state.entries.length > 0;
	if (registered) return !brnComboboxVisibleEntries(state, context).some(brnComboboxIsItemEntry);
	return context.collection === null ? state.kind === 'open' : context.collection.length === 0;
}

export function brnComboboxGroupHidden<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
	group: BrnFilterGroupKey,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	if (state.kind === 'destroyed') return false;
	const members = state.entries.filter((entry) => entry.group === group);
	const visible = brnComboboxVisibleEntries(state, context);
	return members.length > 0 && !members.some((entry) => visible.includes(entry));
}

export function brnComboboxFilled<Key, Value, Cause>(state: BrnComboboxState<Key, Value, Cause>): boolean {
	return state.kind !== 'destroyed' && !brnComboboxValueIsEmpty(state.value);
}
