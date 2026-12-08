import type { BrnCheckboxAriaChecked, BrnCheckboxDataState } from './brn-checkbox-model';

export interface BrnCheckboxFacts {
	readonly checked: boolean;
	readonly indeterminate: boolean;
	readonly disabled: boolean;
	readonly readonly: boolean;
	readonly required: boolean;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly filled: boolean;
	readonly focused: boolean;
	readonly focusVisible: boolean;
	readonly invalid: boolean;
}

export interface BrnCheckboxMarks {
	readonly state: BrnCheckboxDataState;
	readonly checked: '' | null;
	readonly unchecked: '' | null;
	readonly indeterminate: '' | null;
	readonly disabled: '' | null;
	readonly readonly: '' | null;
	readonly required: '' | null;
	readonly touched: '' | null;
	readonly dirty: '' | null;
	readonly filled: '' | null;
	readonly focused: '' | null;
	readonly focusVisible: '' | null;
	readonly invalid: '' | null;
	readonly spartanInvalid: 'true' | null;
}

const UNFOCUSABLE = -1;
const NO_VALUE = '';

export type BrnCheckboxSubmission =
	{ readonly kind: 'native' } | { readonly kind: 'unchecked'; readonly name: string; readonly value: string };

export type BrnCheckboxRole = 'standalone' | 'child' | 'parent';

export interface BrnCheckboxRoleFacts {
	readonly grouped: boolean;
	readonly groupHasAllValues: boolean;
	readonly parent: boolean;
	readonly value: string | null;
}

export interface BrnCheckboxSubmissionFacts {
	readonly checked: boolean;
	readonly role: BrnCheckboxRole;
	readonly grouped: boolean;
	readonly name: string | null;
	readonly uncheckedValue: string | null;
}

function mark(present: boolean): '' | null {
	return present ? '' : null;
}

export function brnCheckboxDataState(checked: boolean, indeterminate: boolean): BrnCheckboxDataState {
	if (indeterminate) return 'indeterminate';
	return checked ? 'checked' : 'unchecked';
}

export function brnCheckboxAriaChecked(checked: boolean, indeterminate: boolean): BrnCheckboxAriaChecked {
	if (indeterminate) return 'mixed';
	return checked ? 'true' : 'false';
}

export function brnCheckboxShown(checked: boolean, indeterminate: boolean): boolean {
	return checked || indeterminate;
}

export function brnCheckboxMarks(facts: BrnCheckboxFacts): BrnCheckboxMarks {
	return {
		state: brnCheckboxDataState(facts.checked, facts.indeterminate),
		checked: mark(facts.checked && !facts.indeterminate),
		unchecked: mark(!facts.checked && !facts.indeterminate),
		indeterminate: mark(facts.indeterminate),
		disabled: mark(facts.disabled),
		readonly: mark(facts.readonly),
		required: mark(facts.required),
		touched: mark(facts.touched),
		dirty: mark(facts.dirty),
		filled: mark(facts.filled),
		focused: mark(facts.focused),
		focusVisible: mark(facts.focusVisible),
		invalid: mark(facts.invalid),
		spartanInvalid: facts.invalid ? 'true' : null,
	};
}

export function brnCheckboxRole(facts: BrnCheckboxRoleFacts): BrnCheckboxRole {
	if (!facts.grouped) return 'standalone';
	if (facts.parent) return facts.groupHasAllValues ? 'parent' : 'standalone';
	return facts.value === null ? 'standalone' : 'child';
}

export function brnCheckboxGroupValue(value: string | null, name: string | null): string | null {
	return value ?? name;
}

export function brnCheckboxSubmission(facts: BrnCheckboxSubmissionFacts): BrnCheckboxSubmission {
	if (
		facts.checked ||
		facts.grouped ||
		facts.role === 'parent' ||
		facts.name === null ||
		facts.name.length === 0 ||
		facts.uncheckedValue === null
	) {
		return { kind: 'native' };
	}
	return { kind: 'unchecked', name: facts.name, value: facts.uncheckedValue };
}

export function brnCheckboxInputValue(value: string | null, grouped: boolean, checked: boolean): string | null {
	if (value === null) return null;
	return grouped && !checked ? NO_VALUE : value;
}

export function brnCheckboxTabIndex(disabled: boolean, tabIndex: number): number {
	return disabled ? UNFOCUSABLE : tabIndex;
}
