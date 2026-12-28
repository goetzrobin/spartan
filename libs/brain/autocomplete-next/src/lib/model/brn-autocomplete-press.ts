import {
	BRN_AUTOCOMPLETE_HANDLED,
	type BrnAutocompleteContext,
	type BrnAutocompleteLive,
	type BrnAutocompleteStep,
	brnAutocompleteRequesting,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';

export function brnAutocompleteInputPressed<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	if (context.disabled) return brnAutocompleteStepped(state);
	switch (state.kind) {
		case 'open': {
			return brnAutocompleteStepped({ ...state, modality: 'pointer' });
		}
		case 'closed':
		case 'closing': {
			if (!context.openOnInputClick) return brnAutocompleteStepped(state);
			return brnAutocompleteRequesting(brnAutocompleteStepped<Key, Value, Cause>(state), {
				kind: 'open',
				reason: 'input-press',
			});
		}
	}
}

export function brnAutocompleteInputAreaPressed<Key, Value, Cause>(
	state: BrnAutocompleteLive<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): BrnAutocompleteStep<Key, Value, Cause> {
	if (context.disabled) return brnAutocompleteStepped(state, [], BRN_AUTOCOMPLETE_HANDLED);
	const pressed = brnAutocompleteInputPressed<Key, Value, Cause>(state, context);
	return {
		state: pressed.state,
		commands: [{ type: 'focus-input' }, ...pressed.commands],
		result: { ...pressed.result, preventDefault: true },
	};
}
