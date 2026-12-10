import { brnFieldUnfocusedIf } from './brn-field-basics';
import type { BrnFieldEvent, BrnFieldLive, BrnFieldRequired } from './brn-field-model';

function brnFieldRequiredBy(dirty: boolean | null, required: BrnFieldRequired): BrnFieldRequired {
	if (dirty === null) return required;
	return dirty ? 'enforced' : 'suppressed';
}

type Live<Handle> = BrnFieldLive<Handle>;

function sameErrors(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((error, index) => error === b[index]);
}
type SettingEvent<Handle> = Extract<
	BrnFieldEvent<Handle>,
	{
		readonly type:
			| 'name-input-changed'
			| 'disabled-input-changed'
			| 'invalid-input-changed'
			| 'touched-input-changed'
			| 'dirty-input-changed'
			| 'validation-mode-input-changed'
			| 'show-errors-input-changed'
			| 'debounce-input-changed'
			| 'fieldset-disabled-changed'
			| 'form-errors-changed'
			| 'form-trigger-changed';
	}
>;

export function brnFieldSettingsAfter<Handle>(state: Live<Handle>, event: SettingEvent<Handle>): Live<Handle> | null {
	switch (event.type) {
		case 'name-input-changed': {
			return state.name === event.name ? null : { ...state, name: event.name };
		}
		case 'disabled-input-changed': {
			if (state.disabledByInput === event.disabled) return null;
			return { ...state, disabledByInput: event.disabled, focus: brnFieldUnfocusedIf(state.focus, event.disabled) };
		}
		case 'invalid-input-changed': {
			return state.invalidInput === event.invalid ? null : { ...state, invalidInput: event.invalid };
		}
		case 'touched-input-changed': {
			return state.touchedInput === event.touched ? null : { ...state, touchedInput: event.touched };
		}
		case 'dirty-input-changed': {
			if (state.dirtyInput === event.dirty) return null;
			return { ...state, dirtyInput: event.dirty, required: brnFieldRequiredBy(event.dirty, state.required) };
		}
		case 'validation-mode-input-changed': {
			return state.modeInput === event.mode ? null : { ...state, modeInput: event.mode };
		}
		case 'show-errors-input-changed': {
			return state.showsInput === event.shows ? null : { ...state, showsInput: event.shows };
		}
		case 'debounce-input-changed': {
			return state.debounceInput === event.debounce ? null : { ...state, debounceInput: event.debounce };
		}
		case 'fieldset-disabled-changed': {
			if (state.fieldsetDisabled === event.disabled) return null;
			return { ...state, fieldsetDisabled: event.disabled, focus: brnFieldUnfocusedIf(state.focus, event.disabled) };
		}
		case 'form-errors-changed': {
			return sameErrors(state.formErrors, event.errors) ? null : { ...state, formErrors: event.errors };
		}
		case 'form-trigger-changed': {
			return state.formTrigger === event.trigger ? null : { ...state, formTrigger: event.trigger };
		}
	}
}
