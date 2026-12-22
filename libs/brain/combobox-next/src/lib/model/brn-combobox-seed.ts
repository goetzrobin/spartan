import { brnComboboxInputValueChanged } from './brn-combobox-input';
import type { BrnComboboxContext, BrnComboboxLive, BrnComboboxStep } from './brn-combobox-model';

export function brnComboboxSeeded<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	text: string,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const step = brnComboboxInputValueChanged<Key, Value, Cause>(state, text, 'none', false, context);
	return step.state.kind === 'open' ? { ...step, state: { ...step.state, query: 'untouched' } } : step;
}
