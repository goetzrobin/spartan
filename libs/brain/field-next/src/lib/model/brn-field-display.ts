import type { BrnFieldContext, BrnFieldState, BrnFieldVerdict } from './brn-field-model';
import { BRN_FIELD_VALIDITY_KEYS, brnFieldErrorsEqual } from './brn-field-validity';
import { brnFieldActiveValidity, brnFieldDisabledOf } from './brn-field-views';

export interface BrnFieldDisplay {
	readonly disabled: boolean;
	readonly validity: BrnFieldVerdict;
	readonly formErrors: readonly string[];
}

export function brnFieldDisplayOf<Handle>(
	state: BrnFieldState<Handle>,
	context: BrnFieldContext,
): BrnFieldDisplay | null {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return {
				disabled: brnFieldDisabledOf(state, context),
				validity: brnFieldActiveValidity(state, context),
				formErrors: state.formErrors,
			};
		}
		case 'destroyed': {
			return null;
		}
	}
}

function sameVerdict(a: BrnFieldVerdict, b: BrnFieldVerdict): boolean {
	switch (a.kind) {
		case 'unchecked':
		case 'valid':
		case 'pending': {
			return a.kind === b.kind;
		}
		case 'invalid': {
			return (
				b.kind === 'invalid' &&
				brnFieldErrorsEqual(a.errors, b.errors) &&
				BRN_FIELD_VALIDITY_KEYS.every((key) => a.flags[key] === b.flags[key])
			);
		}
	}
}

export function brnFieldSameDisplay(a: BrnFieldDisplay, b: BrnFieldDisplay): boolean {
	return (
		a.disabled === b.disabled &&
		sameVerdict(a.validity, b.validity) &&
		a.formErrors.length === b.formErrors.length &&
		a.formErrors.every((error, index) => error === b.formErrors[index])
	);
}
