import {
	BRN_COMBOBOX_CONSUMED,
	BRN_COMBOBOX_HANDLED,
	type BrnComboboxContext,
	type BrnComboboxLive,
	type BrnComboboxStep,
	brnComboboxRequesting,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxKeyOf } from './brn-combobox-query';

export function brnComboboxInputAreaPressed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled) return brnComboboxStepped(state, [], BRN_COMBOBOX_HANDLED);
	const focused = brnComboboxStepped<Key, Value, Cause>(state, [{ type: 'focus-input' }], BRN_COMBOBOX_HANDLED);
	if (!context.openOnInputClick || state.kind === 'open') return focused;
	return brnComboboxRequesting(focused, { kind: 'open', reason: 'input-press' });
}

export function brnComboboxTriggerKeyPressed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	key: string,
	triggerDisabled: boolean,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const pressed = brnComboboxKeyOf(key);
	if (context.disabled || triggerDisabled || (pressed !== 'arrow-down' && pressed !== 'arrow-up'))
		return brnComboboxUnchanged(state);
	const focused = brnComboboxStepped<Key, Value, Cause>(state, [{ type: 'focus-input' }], BRN_COMBOBOX_CONSUMED);
	if (state.kind === 'open') return focused;
	return brnComboboxRequesting(focused, { kind: 'open', reason: 'list-navigation' });
}
