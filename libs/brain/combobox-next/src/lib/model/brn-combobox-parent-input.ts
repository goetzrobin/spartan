import { brnComboboxShowsLabel } from './brn-combobox-closing-text';
import { brnComboboxInputValueChanged } from './brn-combobox-input';
import {
	type BrnComboboxContext,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxUnchanged,
} from './brn-combobox-model';

type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;

function written<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	text: string,
	context: BrnComboboxContext<Key, Value>,
): Live<Key, Value, Cause> {
	if (state.kind !== 'open' || context.normalizeQuery(text) === '' || brnComboboxShowsLabel(state, text, context))
		return state;
	return { ...state, query: 'changed' };
}

export function brnComboboxParentInputChanged<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	text: string,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (text === state.inputValue) return brnComboboxUnchanged(state);
	return brnComboboxInputValueChanged(written(state, text, context), text, 'none', false, context);
}
