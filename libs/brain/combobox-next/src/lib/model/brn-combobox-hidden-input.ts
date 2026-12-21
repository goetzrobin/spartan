import type { BrnComboboxContext, BrnComboboxLive, BrnComboboxStep } from './brn-combobox-model';
import { brnComboboxStepped, brnComboboxUnchanged } from './brn-combobox-model';
import { brnComboboxAutofillEntry, brnComboboxForced } from './brn-combobox-mount';
import { brnComboboxProposed } from './brn-combobox-selection';

type BrnComboboxAutofillSource<Value> =
	| { readonly kind: 'in-collection'; readonly value: Value }
	| { readonly kind: 'in-list'; readonly value: Value }
	| { readonly kind: 'unknown' };

function sourceOf<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	value: string,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxAutofillSource<Value> {
	const wanted = value.toLowerCase();
	const known =
		context.collection.find((item) => context.itemToStringValue(item).toLowerCase() === wanted) ??
		context.collection.find((item) => context.itemToStringLabel(item).toLowerCase() === wanted);
	if (known !== undefined) return { kind: 'in-collection', value: known };
	const listed = brnComboboxAutofillEntry(state.entries, value, context);
	return listed === null ? { kind: 'unknown' } : { kind: 'in-list', value: listed.value };
}

export function brnComboboxHiddenInputAutofilled<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	value: string,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled || context.readOnly || state.value.kind === 'multiple') return brnComboboxUnchanged(state);
	const source = sourceOf(state, value, context);
	switch (source.kind) {
		case 'in-collection': {
			const settled: BrnComboboxLive<Key, Value, Cause> = { ...state, autofill: { kind: 'none' } };
			return brnComboboxProposed(settled, { kind: 'single', value: source.value }, { reason: 'none' }, cause);
		}
		case 'in-list': {
			const forced = brnComboboxForced(state);
			const settled: BrnComboboxLive<Key, Value, Cause> = { ...forced.state, autofill: { kind: 'none' } };
			const picked = { kind: 'single', value: source.value } as const;
			return brnComboboxProposed(settled, picked, { reason: 'none' }, cause, forced.commands);
		}
		case 'unknown': {
			const forced = brnComboboxForced(state);
			return brnComboboxStepped({ ...forced.state, autofill: { kind: 'awaiting', value } }, forced.commands);
		}
	}
}

export function brnComboboxHiddenInputFocused<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
): BrnComboboxStep<Key, Value, Cause> {
	const to = state.inputPlacement === 'in-popup' ? 'trigger' : 'input-or-trigger';
	return brnComboboxStepped(state, [{ type: 'forward-focus', to }]);
}
