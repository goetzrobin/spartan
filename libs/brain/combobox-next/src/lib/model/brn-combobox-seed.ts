import { brnComboboxInputValueChanged } from './brn-combobox-input';
import {
	type BrnComboboxContext,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxStepped,
} from './brn-combobox-model';

export function brnComboboxSeeded<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	text: string,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (text === state.inputValue) {
		return brnComboboxStepped(state.kind === 'open' ? { ...state, query: 'untouched' } : state);
	}
	const step = brnComboboxInputValueChanged<Key, Value, Cause>(state, text, 'none', false, context);
	return step.state.kind === 'open' ? { ...step, state: { ...step.state, query: 'untouched' } } : step;
}
