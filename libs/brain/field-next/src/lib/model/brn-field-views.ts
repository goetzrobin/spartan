import { brnFieldErrorsOf } from './brn-field-errors';
import type {
	BrnFieldActive,
	BrnFieldContext,
	BrnFieldFormsFacts,
	BrnFieldSnapshot,
	BrnFieldState,
	BrnFieldValidityFlags,
	BrnFieldVerdict,
} from './brn-field-model';
import { brnFieldRevealed, brnFieldRevealedByRequest } from './brn-field-reveal';
import { brnFieldForcedInvalid, brnFieldTriggerOf, brnShowErrorsFor } from './brn-field-trigger';
import { brnFieldFormsVerdict } from './brn-field-validity';

export {
	brnFieldForcedInvalid,
	brnFieldTriggerOf,
	brnFieldValidatesOnBlur,
	brnFieldValidatesOnChange,
	brnFieldWaitsForSubmit,
	brnShowErrorsFor,
	brnShowErrorsOnBlur,
	brnShowErrorsOnChange,
	brnShowErrorsOnSubmit,
} from './brn-field-trigger';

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

export function brnFieldDisabledOf(state: Active, _context: BrnFieldContext): boolean {
	return state.disabledByInput || state.fieldsetDisabled || formsDisabled(state);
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
		focused: state.focus.kind === 'focused',
		submitted: brnFieldRevealed(state.reveal),
		errors: brnFieldErrorsOf(raw).map((error) => error.key),
	};
}

function formsShown(state: Active, facts: BrnFieldFormsFacts, context: BrnFieldContext): boolean {
	if (brnFieldRevealedByRequest(state.reveal)) return true;
	const trigger = brnFieldTriggerOf(state, context);
	switch (trigger.kind) {
		case 'rule': {
			return trigger.shows(brnFieldSnapshotOf(state, context));
		}
		case 'mode': {
			if (facts.matched !== null) return facts.matched;
			return brnShowErrorsFor(trigger.mode)(brnFieldSnapshotOf(state, context));
		}
	}
}

function nativeShown(state: Active, context: BrnFieldContext): boolean {
	const trigger = brnFieldTriggerOf(state, context);
	switch (trigger.kind) {
		case 'rule': {
			return trigger.shows(brnFieldSnapshotOf(state, context));
		}
		case 'mode': {
			return true;
		}
	}
}

export function brnFieldActiveValidity(state: Active, context: BrnFieldContext): BrnFieldVerdict {
	switch (state.source.kind) {
		case 'native': {
			return nativeShown(state, context) ? state.validity : { kind: 'unchecked' };
		}
		case 'forms': {
			return formsShown(state, state.source, context) ? brnFieldFormsVerdict(state.source) : { kind: 'unchecked' };
		}
	}
}

export function brnFieldVerdictValid(state: Active, context: BrnFieldContext): boolean | null {
	if (brnFieldForcedInvalid(state)) return false;
	return brnFieldDisabledOf(state, context) ? null : brnFieldValidityValid(brnFieldActiveValidity(state, context));
}

export function brnFieldInvalidShown(valid: boolean | null, disabled: boolean): boolean {
	return valid === false && !disabled;
}

export function brnFieldShowsInvalid(state: Active, context: BrnFieldContext): boolean {
	return brnFieldVerdictValid(state, context) === false;
}

export function brnFieldBlocksSubmit(state: Active, context: BrnFieldContext): boolean {
	return brnFieldInvalidShown(brnFieldVerdictValid(state, context), brnFieldDisabledOf(state, context));
}

function activeFacts(state: Active, context: BrnFieldContext): BrnFieldFacts {
	return {
		disabled: brnFieldDisabledOf(state, context),
		touched: state.touchedInput ?? state.touched,
		dirty: state.dirtyInput ?? state.dirty,
		valid: brnFieldVerdictValid(state, context),
		filled: state.filled,
		focused: state.focus.kind === 'focused',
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
