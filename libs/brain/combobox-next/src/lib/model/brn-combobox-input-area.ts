import {
	BRN_COMBOBOX_HANDLED,
	type BrnComboboxContext,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxRequesting,
	brnComboboxStepped,
} from './brn-combobox-model';

export function brnComboboxInputAreaPressed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled) return brnComboboxStepped(state, [], BRN_COMBOBOX_HANDLED);
	const focused = brnComboboxStepped<Key, Value, Cause>(state, [{ type: 'focus-input' }], BRN_COMBOBOX_HANDLED);
	if (!context.openOnInputClick || state.kind === 'open') return focused;
	return brnComboboxRequesting(focused, { kind: 'open', reason: 'input-press' });
}
