import { brnFieldErrorsOf, brnFieldFlagsOf } from './brn-field-errors';
import { brnFieldClaimsForms } from './brn-field-forms';
import type {
	BrnFieldActive,
	BrnFieldContext,
	BrnFieldFormsFacts,
	BrnFieldRegistered,
	BrnFieldRegistration,
	BrnFieldState,
} from './brn-field-model';
import { BRN_FIELD_NO_FLAGS } from './brn-field-validity';
import {
	brnFieldActiveValidity,
	brnFieldBlocksSubmit,
	brnFieldForcedInvalid,
	type BrnFieldValidityData,
	brnFieldValidityValid,
} from './brn-field-views';

type State = BrnFieldState<unknown>;
type Active = BrnFieldActive<unknown>;

function initialOf(state: Active): unknown {
	switch (state.initialValue.kind) {
		case 'uncaptured': {
			return null;
		}
		case 'captured': {
			return state.initialValue.value;
		}
	}
}

function activeData(state: Active, context: BrnFieldContext): BrnFieldValidityData {
	const validity = brnFieldActiveValidity(state, context);
	const messages = brnFieldErrorsOf(validity).map((error) => error.message);
	const valid = brnFieldForcedInvalid(state) ? false : brnFieldValidityValid(validity);
	return {
		validity: { ...brnFieldFlagsOf(validity), valid },
		error: messages[0] ?? '',
		errors: messages,
		value: state.value,
		initialValue: initialOf(state),
	};
}

export const BRN_FIELD_NO_VALIDITY_DATA: BrnFieldValidityData = {
	validity: { ...BRN_FIELD_NO_FLAGS, valid: null },
	error: '',
	errors: [],
	value: null,
	initialValue: null,
};

export function brnFieldValidityData(state: State, context: BrnFieldContext): BrnFieldValidityData {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return activeData(state, context);
		}
		case 'destroyed': {
			return BRN_FIELD_NO_VALIDITY_DATA;
		}
	}
}

const NO_FORM_ERRORS: readonly string[] = [];

export function brnFieldFormErrorsOf(state: State): readonly string[] {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return state.formErrors;
		}
		case 'destroyed': {
			return NO_FORM_ERRORS;
		}
	}
}

export function brnFieldNameOf(state: State): string | null {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			if (state.name !== null) return state.name;
			return state.control.kind === 'registered' ? state.control.name : null;
		}
		case 'destroyed': {
			return null;
		}
	}
}

export function brnFieldFormsFactsOf(state: State): BrnFieldFormsFacts | null {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return state.source.kind === 'forms' ? state.source : null;
		}
		case 'destroyed': {
			return null;
		}
	}
}

export function brnFieldSubmitBlocked(state: State, context: BrnFieldContext): boolean {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return brnFieldBlocksSubmit(state, context);
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnFieldControlOf<Handle>(state: BrnFieldState<Handle>): BrnFieldRegistration<Handle> {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return state.control;
		}
		case 'destroyed': {
			return { kind: 'none' };
		}
	}
}

export function brnFieldFormsClaimable(state: State, binding: string): boolean {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return brnFieldClaimsForms(state, binding);
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnFieldHandleOf<Handle>(control: BrnFieldRegistration<Handle>): Handle | null {
	switch (control.kind) {
		case 'none': {
			return null;
		}
		case 'registered': {
			return control.handle;
		}
	}
}

export function brnFieldEntryOf<Handle>(
	state: BrnFieldState<Handle>,
	source: string,
): BrnFieldRegistered<Handle> | null {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			if (state.control.kind === 'registered' && state.control.source === source) return state.control;
			return state.earlier.find(({ entry }) => entry.source === source)?.entry ?? null;
		}
		case 'destroyed': {
			return null;
		}
	}
}

export function brnFieldControlNameOf(state: State, source: string): string | null {
	if (state.kind === 'destroyed') return null;
	return state.name ?? brnFieldEntryOf(state, source)?.name ?? null;
}
