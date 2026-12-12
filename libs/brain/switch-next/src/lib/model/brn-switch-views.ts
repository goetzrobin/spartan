import type { BrnSwitchDataState } from './brn-switch-model';

export interface BrnSwitchFacts {
	readonly checked: boolean;
	readonly disabled: boolean;
	readonly readonly: boolean;
	readonly required: boolean;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly focused: boolean;
	readonly focusVisible: boolean;
	readonly invalid: boolean;
}

export interface BrnSwitchMarks {
	readonly state: BrnSwitchDataState;
	readonly checked: '' | null;
	readonly unchecked: '' | null;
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

export type BrnSwitchSubmission =
	{ readonly kind: 'native' } | { readonly kind: 'unchecked'; readonly name: string; readonly value: string };

export interface BrnSwitchSubmissionFacts {
	readonly checked: boolean;
	readonly name: string | null;
	readonly uncheckedValue: string | null;
}

function mark(present: boolean): '' | null {
	return present ? '' : null;
}

export function brnSwitchMarks(facts: BrnSwitchFacts): BrnSwitchMarks {
	return {
		state: facts.checked ? 'checked' : 'unchecked',
		checked: mark(facts.checked),
		unchecked: mark(!facts.checked),
		disabled: mark(facts.disabled),
		readonly: mark(facts.readonly),
		required: mark(facts.required),
		touched: mark(facts.touched),
		dirty: mark(facts.dirty),
		filled: mark(facts.checked),
		focused: mark(facts.focused),
		focusVisible: mark(facts.focusVisible),
		invalid: mark(facts.invalid),
		spartanInvalid: facts.invalid ? 'true' : null,
	};
}

export function brnSwitchSubmission(facts: BrnSwitchSubmissionFacts): BrnSwitchSubmission {
	if (facts.checked || facts.name === null || facts.name.length === 0 || facts.uncheckedValue === null) {
		return { kind: 'native' };
	}
	return { kind: 'unchecked', name: facts.name, value: facts.uncheckedValue };
}

export function brnSwitchTabIndex(disabled: boolean, tabIndex: number): number {
	return disabled ? UNFOCUSABLE : tabIndex;
}
