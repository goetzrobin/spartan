import type {
	BrnComboboxContext,
	BrnComboboxFocusTarget,
	BrnComboboxInputPlacement,
	BrnComboboxLive,
	BrnComboboxStep,
} from './brn-combobox-model';
import { brnComboboxStepped, brnComboboxUnchanged } from './brn-combobox-model';
import { brnComboboxAutofillSourceOf, brnComboboxForced } from './brn-combobox-mount';
import { brnComboboxProposed } from './brn-combobox-selection';

export function brnComboboxHiddenInputAutofilled<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
	value: string,
	cause: Cause,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	if (context.disabled || context.readOnly || state.value.kind === 'multiple') return brnComboboxUnchanged(state);
	const source = brnComboboxAutofillSourceOf(state.entries, value, context, 'any');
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

export function brnComboboxFocusTargetOf(placement: BrnComboboxInputPlacement): BrnComboboxFocusTarget {
	switch (placement) {
		case 'in-popup': {
			return 'trigger';
		}
		case 'beside-trigger': {
			return 'input-or-trigger';
		}
	}
}

export function brnComboboxHiddenInputFocused<Key, Value, Cause>(
	state: BrnComboboxLive<Key, Value, Cause>,
): BrnComboboxStep<Key, Value, Cause> {
	return brnComboboxStepped(state, [{ type: 'forward-focus', to: brnComboboxFocusTargetOf(state.inputPlacement) }]);
}
