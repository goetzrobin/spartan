import type {
	BrnFieldActive,
	BrnFieldContext,
	BrnFieldShowErrors,
	BrnFieldTrigger,
	BrnFieldValidationMode,
} from './brn-field-model';
import { brnFieldRevealed } from './brn-field-reveal';

type Active = BrnFieldActive<unknown>;

export function brnFieldTriggerOf(state: Active, context: BrnFieldContext): BrnFieldTrigger {
	if (state.showsInput !== null) return { kind: 'rule', shows: state.showsInput };
	if (state.modeInput !== null) return { kind: 'mode', mode: state.modeInput };
	return state.formTrigger ?? context.trigger;
}

function controlForced(state: Active): boolean {
	switch (state.control.kind) {
		case 'none': {
			return false;
		}
		case 'registered': {
			return state.control.invalid;
		}
	}
}

export function brnFieldForcedInvalid(state: Active): boolean {
	return state.invalidInput || state.formErrors.length > 0 || controlForced(state);
}

export const brnShowErrorsOnSubmit: BrnFieldShowErrors = (field) => field.submitted;
export const brnShowErrorsOnBlur: BrnFieldShowErrors = (field) => field.touched || field.submitted;
export const brnShowErrorsOnChange: BrnFieldShowErrors = (field) => field.dirty || field.submitted;

export function brnShowErrorsFor(mode: BrnFieldValidationMode): BrnFieldShowErrors {
	switch (mode) {
		case 'onSubmit': {
			return brnShowErrorsOnSubmit;
		}
		case 'onBlur': {
			return brnShowErrorsOnBlur;
		}
		case 'onChange': {
			return brnShowErrorsOnChange;
		}
	}
}

export function brnFieldValidatesOnChange(state: Active, context: BrnFieldContext): boolean {
	const trigger = brnFieldTriggerOf(state, context);
	switch (trigger.kind) {
		case 'rule': {
			return true;
		}
		case 'mode': {
			switch (trigger.mode) {
				case 'onChange': {
					return true;
				}
				case 'onSubmit': {
					return brnFieldRevealed(state.reveal);
				}
				case 'onBlur': {
					return false;
				}
			}
		}
	}
}

export function brnFieldValidatesOnBlur(state: Active, context: BrnFieldContext): boolean {
	const trigger = brnFieldTriggerOf(state, context);
	switch (trigger.kind) {
		case 'rule': {
			return false;
		}
		case 'mode': {
			return trigger.mode === 'onBlur';
		}
	}
}

export function brnFieldWaitsForSubmit(state: Active, context: BrnFieldContext): boolean {
	const trigger = brnFieldTriggerOf(state, context);
	switch (trigger.kind) {
		case 'rule': {
			return false;
		}
		case 'mode': {
			return trigger.mode === 'onSubmit';
		}
	}
}
