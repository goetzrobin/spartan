import { brnFieldErrorsOf } from './brn-field-errors';
import type {
	BrnFieldActive,
	BrnFieldContext,
	BrnFieldFormsFacts,
	BrnFieldShowErrors,
	BrnFieldSnapshot,
	BrnFieldState,
	BrnFieldValidationMode,
	BrnFieldValidityFlags,
	BrnFieldVerdict,
} from './brn-field-model';
import { brnFieldFormsVerdict } from './brn-field-validity';

type State = BrnFieldState<unknown>;
type Active = BrnFieldActive<unknown>;

export type BrnFieldMark = '' | null;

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

export function brnFieldModeOf(state: Active, context: BrnFieldContext): BrnFieldValidationMode {
	return state.modeInput ?? context.mode;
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

function rawValidity(state: Active): BrnFieldVerdict {
	switch (state.source.kind) {
		case 'native': {
			return state.validity;
		}
		case 'forms': {
			return brnFieldFormsVerdict(state.source);
		}
	}
}

function submittedOf(state: Active): boolean {
	switch (state.source.kind) {
		case 'native': {
			return state.submitted || state.revealed;
		}
		case 'forms': {
			return state.submitted || state.revealed || state.source.submitted;
		}
	}
}

export function brnFieldSnapshotOf(state: Active, context: BrnFieldContext): BrnFieldSnapshot {
	const raw = rawValidity(state);
	return {
		valid: raw.kind === 'valid',
		invalid: raw.kind === 'invalid',
		pending: raw.kind === 'pending',
		disabled: brnFieldDisabledOf(state, context),
		touched: state.touchedInput ?? state.touched,
		dirty: state.dirtyInput ?? state.dirty,
		filled: state.filled,
		focused: state.focused,
		submitted: submittedOf(state),
		errors: brnFieldErrorsOf(raw).map((error) => error.key),
	};
}

function formsShown(state: Active, facts: BrnFieldFormsFacts, context: BrnFieldContext): boolean {
	if (state.revealed) return true;
	if (context.shows !== null) return context.shows(brnFieldSnapshotOf(state, context));
	if (facts.matched !== null) return facts.matched;
	return brnShowErrorsFor(brnFieldModeOf(state, context))(brnFieldSnapshotOf(state, context));
}

export function brnFieldActiveValidity(state: Active, context: BrnFieldContext): BrnFieldVerdict {
	switch (state.source.kind) {
		case 'native': {
			if (context.shows === null || context.shows(brnFieldSnapshotOf(state, context))) return state.validity;
			return { kind: 'unchecked' };
		}
		case 'forms': {
			return formsShown(state, state.source, context) ? brnFieldFormsVerdict(state.source) : { kind: 'unchecked' };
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

const NO_SNAPSHOT: BrnFieldSnapshot = {
	valid: false,
	invalid: false,
	pending: false,
	disabled: false,
	touched: false,
	dirty: false,
	filled: false,
	focused: false,
	submitted: false,
	errors: [],
};

export function brnFieldSnapshot(state: State, context: BrnFieldContext): BrnFieldSnapshot {
	switch (state.kind) {
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			return brnFieldSnapshotOf(state, context);
		}
		case 'destroyed': {
			return NO_SNAPSHOT;
		}
	}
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
