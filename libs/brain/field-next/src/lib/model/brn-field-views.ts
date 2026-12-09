import type {
	BrnFieldActive,
	BrnFieldContext,
	BrnFieldIssue,
	BrnFieldState,
	BrnFieldValidationMode,
	BrnFieldValidityFlags,
	BrnFieldVerdict,
} from './brn-field-model';
import { BRN_FIELD_NO_FLAGS, brnFieldFormsValidity, brnFieldIsValidityKey } from './brn-field-validity';

type State = BrnFieldState<unknown>;
type Active = BrnFieldActive<unknown>;

export type BrnFieldMark = '' | null;
export type BrnFieldMatch = boolean | string;

export interface BrnFieldFacts {
	readonly disabled: boolean;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly valid: boolean | null;
	readonly filled: boolean;
	readonly focused: boolean;
}

export interface BrnFieldMarks {
	readonly disabled: BrnFieldMark;
	readonly touched: BrnFieldMark;
	readonly dirty: BrnFieldMark;
	readonly valid: BrnFieldMark;
	readonly invalid: BrnFieldMark;
	readonly filled: BrnFieldMark;
	readonly focused: BrnFieldMark;
}

export interface BrnFieldValidityData {
	readonly validity: BrnFieldValidityFlags & { readonly valid: boolean | null };
	readonly error: string;
	readonly errors: readonly string[];
	readonly value: unknown;
	readonly initialValue: unknown;
}

export const BRN_FIELD_NO_FACTS: BrnFieldFacts = {
	disabled: false,
	touched: false,
	dirty: false,
	valid: null,
	filled: false,
	focused: false,
};

const NO_ERRORS: readonly BrnFieldIssue[] = [];

const NATIVE_MODE: BrnFieldValidationMode = 'onSubmit';
const FORMS_MODE: BrnFieldValidationMode = 'onBlur';

function sourceMode(state: Active): BrnFieldValidationMode {
	switch (state.source.kind) {
		case 'native': {
			return NATIVE_MODE;
		}
		case 'forms': {
			return FORMS_MODE;
		}
	}
}

export function brnFieldModeOf(state: Active, context: BrnFieldContext): BrnFieldValidationMode {
	return state.modeInput ?? context.mode ?? sourceMode(state);
}

export function brnFieldValidatesOnChange(state: Active, context: BrnFieldContext): boolean {
	switch (brnFieldModeOf(state, context)) {
		case 'onChange': {
			return true;
		}
		case 'onSubmit': {
			return state.submitted;
		}
		case 'onBlur': {
			return false;
		}
	}
}

function formsDisabled(state: Active): boolean {
	switch (state.source.kind) {
		case 'native': {
			return false;
		}
		case 'forms': {
			return state.source.status === 'disabled';
		}
	}
}

export function brnFieldDisabledOf(state: Active, context: BrnFieldContext): boolean {
	return state.disabledByInput || context.fieldsetDisabled || formsDisabled(state);
}

export function brnFieldValidityValid(validity: BrnFieldVerdict): boolean | null {
	switch (validity.kind) {
		case 'unchecked':
		case 'pending': {
			return null;
		}
		case 'valid': {
			return true;
		}
		case 'invalid': {
			return false;
		}
	}
}

export function brnFieldActiveValidity(state: Active, context: BrnFieldContext): BrnFieldVerdict {
	switch (state.source.kind) {
		case 'native': {
			return state.validity;
		}
		case 'forms': {
			return brnFieldFormsValidity(state, state.source, brnFieldModeOf(state, context));
		}
	}
}

export function brnFieldShowsInvalid(state: Active, context: BrnFieldContext): boolean {
	if (state.invalidInput || context.externalInvalid) return true;
	return !brnFieldDisabledOf(state, context) && brnFieldActiveValidity(state, context).kind === 'invalid';
}

function activeFacts(state: Active, context: BrnFieldContext): BrnFieldFacts {
	const disabled = brnFieldDisabledOf(state, context);
	const computed = disabled ? null : brnFieldValidityValid(brnFieldActiveValidity(state, context));
	return {
		disabled,
		touched: state.touchedInput ?? state.touched,
		dirty: state.dirtyInput ?? state.dirty,
		valid: state.invalidInput || context.externalInvalid ? false : computed,
		filled: state.filled,
		focused: state.focused,
	};
}

export function brnFieldFacts(state: State, context: BrnFieldContext): BrnFieldFacts {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return activeFacts(state, context);
		}
		case 'destroyed': {
			return BRN_FIELD_NO_FACTS;
		}
	}
}

function mark(on: boolean): BrnFieldMark {
	return on ? '' : null;
}

export function brnFieldMarks(facts: BrnFieldFacts): BrnFieldMarks {
	return {
		disabled: mark(facts.disabled),
		touched: mark(facts.touched),
		dirty: mark(facts.dirty),
		valid: mark(facts.valid === true),
		invalid: mark(facts.valid === false),
		filled: mark(facts.filled),
		focused: mark(facts.focused),
	};
}

export function brnFieldValidityOf(state: State, context: BrnFieldContext): BrnFieldVerdict {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return brnFieldActiveValidity(state, context);
		}
		case 'destroyed': {
			return { kind: 'unchecked' };
		}
	}
}

export function brnFieldErrorsOf(validity: BrnFieldVerdict): readonly BrnFieldIssue[] {
	switch (validity.kind) {
		case 'unchecked':
		case 'valid':
		case 'pending': {
			return NO_ERRORS;
		}
		case 'invalid': {
			return validity.errors;
		}
	}
}

export function brnFieldFlagsOf(validity: BrnFieldVerdict): BrnFieldValidityFlags {
	switch (validity.kind) {
		case 'unchecked':
		case 'valid':
		case 'pending': {
			return BRN_FIELD_NO_FLAGS;
		}
		case 'invalid': {
			return validity.flags;
		}
	}
}

function matches(validity: BrnFieldVerdict, match: string): boolean {
	switch (validity.kind) {
		case 'unchecked':
		case 'valid':
		case 'pending': {
			return false;
		}
		case 'invalid': {
			if (validity.errors.some((error) => error.key === match)) return true;
			return brnFieldIsValidityKey(match) && validity.flags[match];
		}
	}
}

export function brnFieldErrorShown(
	validity: BrnFieldVerdict,
	match: BrnFieldMatch,
	disabled: boolean,
	formErrors: readonly string[],
): boolean {
	if (match === true) return true;
	if (disabled) return false;
	if (typeof match === 'string') return matches(validity, match);
	return formErrors.length > 0 || validity.kind === 'invalid';
}

function worded(errors: readonly BrnFieldIssue[]): readonly string[] {
	return errors.map((error) => error.message).filter((message) => message.length > 0);
}

export function brnFieldErrorMessages(
	validity: BrnFieldVerdict,
	match: BrnFieldMatch,
	formErrors: readonly string[],
): readonly string[] {
	const errors = brnFieldErrorsOf(validity);
	if (typeof match === 'string') {
		const own = errors.filter((error) => error.key === match);
		return worded(own.length > 0 ? own : errors);
	}
	return formErrors.length > 0 ? formErrors : worded(errors);
}
