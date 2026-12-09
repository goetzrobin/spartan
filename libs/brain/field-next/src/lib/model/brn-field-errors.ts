import type { BrnFieldIssue, BrnFieldValidityFlags, BrnFieldVerdict } from './brn-field-model';
import { BRN_FIELD_NO_FLAGS, brnFieldIsValidityKey } from './brn-field-validity';

export type BrnFieldMatch = boolean | string;

const NO_ERRORS: readonly BrnFieldIssue[] = [];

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

export function brnFieldErrorMatchOf(
	match: BrnFieldMatch,
	validator: BrnFieldMatch,
	forceShow: BrnFieldMatch,
): BrnFieldMatch {
	if (forceShow === true || match === true) return true;
	return match === false ? validator : match;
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
