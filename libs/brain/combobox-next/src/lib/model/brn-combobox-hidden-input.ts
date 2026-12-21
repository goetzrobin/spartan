import type { BrnComboboxContext, BrnComboboxLive, BrnComboboxStep } from './brn-combobox-model';
import { brnComboboxStepped, brnComboboxUnchanged } from './brn-combobox-model';
import { brnComboboxAutofillEntry, brnComboboxForced } from './brn-combobox-mount';
import { brnComboboxProposed } from './brn-combobox-selection';

export function brnComboboxHiddenInputAutofilled<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	value: string,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled || context.readOnly || state.value.kind === 'multiple') return brnComboboxUnchanged(state);
	const wanted = value.toLowerCase();
	const known =
		context.collection.find((item) => context.itemToStringValue(item).toLowerCase() === wanted) ??
		context.collection.find((item) => context.itemToStringLabel(item).toLowerCase() === wanted);
	const listed = brnComboboxAutofillEntry(state.entries, value, context);
	if (listed === null && known !== undefined) {
		const settled: BrnComboboxLive<Key, Value, Cause> = { ...state, autofill: { kind: 'none' } };
		return brnComboboxProposed(settled, { kind: 'single', value: known }, { reason: 'none' }, cause);
	}
	const forced = brnComboboxForced(state);
	const matched = listed;
	if (matched === null) {
		return brnComboboxStepped({ ...forced.state, autofill: { kind: 'awaiting', value } }, forced.commands);
	}
	const ready: BrnComboboxLive<Key, Value, Cause> = { ...forced.state, autofill: { kind: 'none' } };
	return brnComboboxProposed(
		ready,
		{ kind: 'single', value: matched.value },
		{ reason: 'none' },
		cause,
		forced.commands,
	);
}

export function brnComboboxHiddenInputFocused<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
): BrnComboboxStep<Key, Value, Cause> {
	const to = state.inputPlacement === 'in-popup' ? 'trigger' : 'input-or-trigger';
	return brnComboboxStepped(state, [{ type: 'forward-focus', to }]);
}
