import type {
	BrnComboboxContext,
	BrnComboboxEntry,
	BrnComboboxEntryRole,
	BrnComboboxLive,
	BrnComboboxOpen,
	BrnComboboxState,
} from './brn-combobox-model';
import { brnComboboxIsItemEntry, brnComboboxRenderedOf } from './brn-combobox-query';

export type BrnComboboxSelectAllState = 'checked' | 'mixed' | 'unchecked';

type SelectAllRole<Value> = Extract<BrnComboboxEntryRole<Value>, { readonly kind: 'select-all' }>;

export function brnComboboxSelectAllRoleOf<Key, Value>(
	entry: BrnComboboxEntry<Key, Value>,
): SelectAllRole<Value> | null {
	switch (entry.role.kind) {
		case 'item': {
			return null;
		}
		case 'select-all': {
			return entry.role;
		}
	}
}

export function brnComboboxSelectAllScope<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	role: SelectAllRole<Value>,
	context: BrnComboboxContext<Key, Value>,
): readonly Value[] {
	return brnComboboxRenderedOf(state, context)
		.filter((entry) => brnComboboxIsItemEntry(entry) && !entry.disabled && role.includes(entry.value))
		.map((entry) => entry.value);
}

function chosen<Key, Value>(values: readonly Value[], item: Value, context: BrnComboboxContext<Key, Value>): boolean {
	return values.some((value) => context.isItemEqualToValue(item, value));
}

function stateOf<Key, Value>(
	values: readonly Value[],
	scope: readonly Value[],
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxSelectAllState {
	const selected = scope.filter((item) => chosen(values, item, context)).length;
	if (selected === 0) return 'unchecked';
	return selected === scope.length ? 'checked' : 'mixed';
}

export function brnComboboxSelectAllState<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
	key: Key,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxSelectAllState {
	if (state.kind === 'destroyed' || state.value.kind === 'single') return 'unchecked';
	const entry = state.entries.find((candidate) => candidate.key === key);
	const role = entry === undefined ? null : brnComboboxSelectAllRoleOf(entry);
	if (role === null) return 'unchecked';
	return stateOf(state.value.values, brnComboboxSelectAllScope(state, role, context), context);
}

export function brnComboboxSelectAllToggled<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	values: readonly Value[],
	role: SelectAllRole<Value>,
	context: BrnComboboxContext<Key, Value>,
): readonly Value[] {
	const scope = brnComboboxSelectAllScope(state, role, context);
	switch (stateOf(values, scope, context)) {
		case 'checked': {
			return values.filter((value) => !scope.some((item) => context.isItemEqualToValue(item, value)));
		}
		case 'mixed':
		case 'unchecked': {
			return [...values, ...scope.filter((item) => !chosen(values, item, context))];
		}
	}
}

export function brnComboboxToggledValues<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	entry: BrnComboboxEntry<Key, Value>,
	values: readonly Value[],
	context: BrnComboboxContext<Key, Value>,
): readonly Value[] {
	const all = brnComboboxSelectAllRoleOf(entry);
	if (all !== null) return brnComboboxSelectAllToggled(state, values, all, context);
	const chosen = values.some((value) => context.isItemEqualToValue(entry.value, value));
	return chosen ? values.filter((value) => !context.isItemEqualToValue(entry.value, value)) : [...values, entry.value];
}
