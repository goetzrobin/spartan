import type {
	BrnFieldActive,
	BrnFieldFormsFacts,
	BrnFieldIssue,
	BrnFieldNative,
	BrnFieldValidationMode,
	BrnFieldValidityFlags,
	BrnFieldValidityKey,
	BrnFieldVerdict,
} from './brn-field-model';

export const BRN_FIELD_VALIDITY_KEYS: readonly BrnFieldValidityKey[] = [
	'badInput',
	'customError',
	'patternMismatch',
	'rangeOverflow',
	'rangeUnderflow',
	'stepMismatch',
	'tooLong',
	'tooShort',
	'typeMismatch',
	'valueMissing',
];

export const BRN_FIELD_NO_FLAGS: BrnFieldValidityFlags = {
	badInput: false,
	customError: false,
	patternMismatch: false,
	rangeOverflow: false,
	rangeUnderflow: false,
	stepMismatch: false,
	tooLong: false,
	tooShort: false,
	typeMismatch: false,
	valueMissing: false,
};

export const BRN_FIELD_NO_NATIVE: BrnFieldNative = { present: false, flags: BRN_FIELD_NO_FLAGS, message: '' };

const CUSTOM_ERROR: BrnFieldValidityKey = 'customError';
const VALUE_MISSING: BrnFieldValidityKey = 'valueMissing';

const FORMS_KEY_FLAGS: Readonly<Record<string, BrnFieldValidityKey>> = {
	required: 'valueMissing',
	minlength: 'tooShort',
	minLength: 'tooShort',
	maxlength: 'tooLong',
	maxLength: 'tooLong',
	min: 'rangeUnderflow',
	max: 'rangeOverflow',
	pattern: 'patternMismatch',
	email: 'typeMismatch',
};

export function brnFieldIsValidityKey(key: string): key is BrnFieldValidityKey {
	return BRN_FIELD_VALIDITY_KEYS.some((known) => known === key);
}

export function brnFieldFlagOf(key: string): BrnFieldValidityKey {
	if (brnFieldIsValidityKey(key)) return key;
	return FORMS_KEY_FLAGS[key] ?? CUSTOM_ERROR;
}

export function brnFieldFlagsFail(flags: BrnFieldValidityFlags): boolean {
	return BRN_FIELD_VALIDITY_KEYS.some((key) => flags[key]);
}

export function brnFieldOtherErrorFails(flags: BrnFieldValidityFlags, ignored: BrnFieldValidityKey | null): boolean {
	return BRN_FIELD_VALIDITY_KEYS.some((key) => key !== VALUE_MISSING && key !== ignored && flags[key]);
}

function firstFailing(flags: BrnFieldValidityFlags): BrnFieldValidityKey {
	return BRN_FIELD_VALIDITY_KEYS.find((key) => key !== CUSTOM_ERROR && flags[key]) ?? CUSTOM_ERROR;
}

export function brnFieldNativeFlags(native: BrnFieldNative, markedDirty: boolean): BrnFieldValidityFlags {
	if (!native.present) return BRN_FIELD_NO_FLAGS;
	if (native.flags.valueMissing && !markedDirty && !brnFieldOtherErrorFails(native.flags, null)) {
		return { ...native.flags, valueMissing: false };
	}
	return native.flags;
}

export function brnFieldNativeMessages(native: BrnFieldNative): readonly string[] {
	return native.present && native.message.length > 0 ? [native.message] : [];
}

export function brnFieldPublished(flags: BrnFieldValidityFlags, messages: readonly string[]): BrnFieldVerdict {
	if (!brnFieldFlagsFail(flags)) return { kind: 'valid' };
	const key = firstFailing(flags);
	return { kind: 'invalid', flags, errors: messages.map((message) => ({ key, message })) };
}

export function brnFieldCustomInvalid(flags: BrnFieldValidityFlags, messages: readonly string[]): BrnFieldVerdict {
	return {
		kind: 'invalid',
		flags: { ...flags, customError: true },
		errors: messages.map((message) => ({ key: CUSTOM_ERROR, message })),
	};
}

function formsFlags(errors: readonly BrnFieldIssue[]): BrnFieldValidityFlags {
	return errors.reduce<BrnFieldValidityFlags>(
		(flags, error) => ({ ...flags, [brnFieldFlagOf(error.key)]: true }),
		errors.length === 0 ? { ...BRN_FIELD_NO_FLAGS, customError: true } : BRN_FIELD_NO_FLAGS,
	);
}

export function brnFieldFormsVerdict(facts: BrnFieldFormsFacts): BrnFieldVerdict {
	switch (facts.status) {
		case 'valid': {
			return { kind: 'valid' };
		}
		case 'pending': {
			return { kind: 'pending' };
		}
		case 'disabled': {
			return { kind: 'unchecked' };
		}
		case 'invalid': {
			return { kind: 'invalid', flags: formsFlags(facts.errors), errors: facts.errors };
		}
	}
}

function formsRevealed(
	state: BrnFieldActive<unknown>,
	facts: BrnFieldFormsFacts,
	mode: BrnFieldValidationMode,
): boolean {
	if (state.submitted || state.revealed || facts.submitted) return true;
	switch (mode) {
		case 'onSubmit': {
			return false;
		}
		case 'onBlur': {
			return facts.touched;
		}
		case 'onChange': {
			return facts.dirty;
		}
	}
}

export function brnFieldFormsValidity(
	state: BrnFieldActive<unknown>,
	facts: BrnFieldFormsFacts,
	mode: BrnFieldValidationMode,
): BrnFieldVerdict {
	return formsRevealed(state, facts, mode) ? brnFieldFormsVerdict(facts) : { kind: 'unchecked' };
}

export function brnFieldValuesEqual(a: unknown, b: unknown): boolean {
	if (Object.is(a, b)) return true;
	if (!Array.isArray(a) || !Array.isArray(b)) return false;
	return a.length === b.length && a.every((item, index) => Object.is(item, b[index]));
}

export function brnFieldErrorsEqual(a: readonly BrnFieldIssue[], b: readonly BrnFieldIssue[]): boolean {
	if (a.length !== b.length) return false;
	return a.every((error, index) =>
		b.some((other, at) => at === index && other.key === error.key && other.message === error.message),
	);
}

export function brnFieldFactsEqual(a: BrnFieldFormsFacts, b: BrnFieldFormsFacts): boolean {
	return (
		a.status === b.status &&
		a.touched === b.touched &&
		a.dirty === b.dirty &&
		a.submitted === b.submitted &&
		a.filled === b.filled &&
		brnFieldErrorsEqual(a.errors, b.errors)
	);
}
