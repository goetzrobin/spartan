import {
	type BrnAutocompleteContext,
	type BrnAutocompleteInline,
	type BrnAutocompleteLive,
	type BrnAutocompleteStep,
	type BrnAutocompleteValueOwner,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';

type Owner<Key, Value, Cause> = BrnAutocompleteLive<Key, Value, Cause> | BrnAutocompleteInline<Key, Value, Cause>;

export function brnAutocompleteHiddenInputOwnsValue<Key, Value, Cause>(state: Owner<Key, Value, Cause>): boolean {
	return state.kind !== 'inline' && state.inputPlacement === 'in-popup';
}

export function brnAutocompleteValueOwner<Key, Value, Cause>(
	state: Owner<Key, Value, Cause>,
): BrnAutocompleteValueOwner {
	return brnAutocompleteHiddenInputOwnsValue(state) ? 'hidden-input' : 'visible-input';
}

export function brnAutocompleteHiddenInputAutofilled<Key, Value, Cause>(
	state: Owner<Key, Value, Cause>,
	value: string,
	cause: Cause,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	if (!brnAutocompleteHiddenInputOwnsValue(state) || context.disabled || context.readOnly || value === state.value) {
		return brnAutocompleteStepped(state);
	}
	return brnAutocompleteStepped(state, [{ type: 'propose-value', value, reason: 'none', cause }]);
}

export function brnAutocompleteHiddenInputFocused<Key, Value, Cause>(
	state: Owner<Key, Value, Cause>,
): BrnAutocompleteStep<Key, Value, Cause> {
	const to = brnAutocompleteHiddenInputOwnsValue(state) ? 'trigger' : 'input-or-trigger';
	return brnAutocompleteStepped(state, [{ type: 'forward-focus', to }]);
}
