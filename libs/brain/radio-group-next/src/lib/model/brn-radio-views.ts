import type { BrnCheckedState } from '@spartan-ng/brain/core';
import type { BrnRadioState } from './brn-radio-model';

export type BrnRadioDataState = BrnCheckedState;
export type BrnRadioMark = '' | null;
export type BrnRadioValidity = 'none' | 'valid' | 'invalid';

export interface BrnRadioControlFacts {
	readonly disabled: boolean;
	readonly readonly: boolean;
	readonly required: boolean;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly filled: boolean;
	readonly focused: boolean;
	readonly focusVisible: boolean;
	readonly validity: BrnRadioValidity;
}

export interface BrnRadioGroupMarks {
	readonly disabled: BrnRadioMark;
	readonly readonly: BrnRadioMark;
	readonly required: BrnRadioMark;
	readonly touched: BrnRadioMark;
	readonly dirty: BrnRadioMark;
	readonly filled: BrnRadioMark;
	readonly focused: BrnRadioMark;
	readonly focusVisible: BrnRadioMark;
	readonly invalid: BrnRadioMark;
	readonly spartanInvalid: 'true' | null;
}

export interface BrnRadioMarks extends BrnRadioGroupMarks {
	readonly state: BrnRadioDataState;
	readonly checked: BrnRadioMark;
	readonly unchecked: BrnRadioMark;
	readonly valid: BrnRadioMark;
}

export const BRN_RADIO_STANDALONE_VALUE = '';

const EMPTY_SERIALIZED = '';
const UNFOCUSABLE = -1;

function mark(present: boolean): BrnRadioMark {
	return present ? '' : null;
}

export function brnRadioValidity(valid: boolean | null, invalid: boolean): BrnRadioValidity {
	if (invalid) return 'invalid';
	return valid === true ? 'valid' : 'none';
}

export function brnRadioGroupMarks(facts: BrnRadioControlFacts): BrnRadioGroupMarks {
	return {
		disabled: mark(facts.disabled),
		readonly: mark(facts.readonly),
		required: mark(facts.required),
		touched: mark(facts.touched),
		dirty: mark(facts.dirty),
		filled: mark(facts.filled),
		focused: mark(facts.focused),
		focusVisible: mark(facts.focusVisible),
		invalid: mark(facts.validity === 'invalid'),
		spartanInvalid: facts.validity === 'invalid' ? 'true' : null,
	};
}

export function brnRadioMarks(checked: boolean, facts: BrnRadioControlFacts): BrnRadioMarks {
	return {
		...brnRadioGroupMarks(facts),
		state: checked ? 'checked' : 'unchecked',
		checked: mark(checked),
		unchecked: mark(!checked),
		valid: mark(facts.validity === 'valid'),
	};
}

export function brnRadioGroupFilled(value: unknown): boolean {
	return value !== null && value !== undefined;
}

export function brnRadioStandaloneChecked(value: unknown): boolean {
	return value === BRN_RADIO_STANDALONE_VALUE;
}

export function brnRadioSerializedValue(value: unknown): string {
	if (value === null || value === undefined) return EMPTY_SERIALIZED;
	if (typeof value === 'string') return value;
	try {
		const serialized: unknown = JSON.stringify(value);
		return typeof serialized === 'string' ? serialized : String(value);
	} catch {
		return String(value);
	}
}

export function brnRadioTabIndex(override: number | null, composite: 0 | -1 | null, disabled: boolean): number | null {
	if (override !== null) return override;
	if (composite !== null) return composite;
	return disabled ? UNFOCUSABLE : null;
}

export function brnRadioStartingStyle(state: BrnRadioState<unknown, unknown, unknown>): BrnRadioMark {
	return mark(state.kind === 'entering');
}

export function brnRadioEndingStyle(state: BrnRadioState<unknown, unknown, unknown>): BrnRadioMark {
	return mark(state.kind === 'leaving');
}

export interface BrnRadioFocusCandidate<Radio> {
	readonly radio: Radio;
	readonly checked: boolean;
	readonly disabled: boolean;
}

export function brnRadioGroupFocusRadio<Radio>(candidates: readonly BrnRadioFocusCandidate<Radio>[]): Radio | null {
	const enabled = candidates.filter((candidate) => !candidate.disabled);
	return (enabled.find((candidate) => candidate.checked) ?? enabled[0])?.radio ?? null;
}
