import type { BrnComboboxContext, BrnComboboxEntry, BrnComboboxLive, BrnComboboxStep } from './brn-combobox-model';
import { brnComboboxStepped, brnComboboxUnchanged } from './brn-combobox-model';
import { brnComboboxProposed } from './brn-combobox-selection';

function matchedEntry<Key, Value>(
	entries: readonly BrnComboboxEntry<Key, Value>[],
	value: string,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxEntry<Key, Value> | null {
	const wanted = value.toLowerCase();
	const serialized = entries.find(
		(entry) =>
			context.itemToStringValue(entry.value).toLowerCase() === wanted ||
			context.itemToStringLabel(entry.value).toLowerCase() === wanted,
	);
	return serialized ?? entries.find((entry) => entry.label.toLowerCase() === wanted) ?? null;
}

export function brnComboboxHiddenInputAutofilled<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value>,
	value: string,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled || context.readOnly || state.value.kind === 'multiple') return brnComboboxUnchanged(state);
	const matched = matchedEntry(state.entries, value, context);
	if (matched === null) return brnComboboxUnchanged(state);
	return brnComboboxProposed(state, { kind: 'single', value: matched.value }, { reason: 'none' }, cause);
}

export function brnComboboxHiddenInputFocused<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const to = state.inputPlacement === 'in-popup' ? 'trigger' : 'input-or-trigger';
	return brnComboboxStepped(state, [{ type: 'forward-focus', to }]);
}
