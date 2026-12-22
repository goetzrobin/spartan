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
import { brnComboboxArrowOpened } from './brn-combobox-opening';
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
	if (state.kind === 'open') return brnComboboxStepped(state, [{ type: 'focus-input' }], BRN_COMBOBOX_CONSUMED);
	const opened = brnComboboxArrowOpened<Key, Value, Cause>(state, pressed);
	return brnComboboxStepped(opened.state, [{ type: 'focus-input' }], {
		...BRN_COMBOBOX_CONSUMED,
		request: opened.result.request,
	});
}

export function brnComboboxInputPressed<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled) return brnComboboxUnchanged(state);
	switch (state.kind) {
		case 'open': {
			return brnComboboxStepped({ ...state, modality: 'pointer' });
		}
		case 'closed':
		case 'closing': {
			if (!context.openOnInputClick) return brnComboboxUnchanged(state);
			return brnComboboxRequesting(brnComboboxUnchanged<Key, Value, Cause>(state), {
				kind: 'open',
				reason: 'input-press',
			});
		}
	}
}
