import type { BrnCheckboxGroupMemberFacts, BrnCheckboxGroupState } from './brn-checkbox-group-model';

export interface BrnCheckboxGroupParent {
	readonly checked: boolean;
	readonly mixed: boolean;
}

export interface BrnCheckboxGroupFacts {
	readonly disabled: boolean;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly filled: boolean;
	readonly focused: boolean;
	readonly invalid: boolean;
}

export interface BrnCheckboxGroupMarks {
	readonly disabled: '' | null;
	readonly touched: '' | null;
	readonly dirty: '' | null;
	readonly filled: '' | null;
	readonly focused: '' | null;
	readonly invalid: '' | null;
}

const SEPARATOR = ' ';

function mark(present: boolean): '' | null {
	return present ? '' : null;
}

export function brnCheckboxGroupMembers<Member>(state: BrnCheckboxGroupState<Member>): readonly Member[] {
	switch (state.kind) {
		case 'live': {
			return state.members;
		}
		case 'destroyed': {
			return [];
		}
	}
}

export function brnCheckboxGroupParent(value: readonly string[], allValues: readonly string[]): BrnCheckboxGroupParent {
	const checked = value.length === allValues.length;
	return { checked, mixed: !checked && value.length > 0 };
}

export function brnCheckboxGroupDisabledValues(members: readonly BrnCheckboxGroupMemberFacts[]): readonly string[] {
	const states = new Map<string, boolean>();
	for (const member of members) {
		if (member.value !== null) states.set(member.value, member.disabled);
	}
	return [...states].filter(([, disabled]) => disabled).map(([value]) => value);
}

export type BrnCheckboxGroupParentMode = 'two-state' | 'three-state';

export interface BrnCheckboxGroupParentTargets {
	readonly mode: BrnCheckboxGroupParentMode;
	readonly all: readonly string[];
	readonly none: readonly string[];
}

export function brnCheckboxGroupParentTargets(
	allValues: readonly string[],
	members: readonly BrnCheckboxGroupMemberFacts[],
	snapshot: readonly string[],
): BrnCheckboxGroupParentTargets {
	const disabled = brnCheckboxGroupDisabledValues(members);
	const none = allValues.filter((value) => disabled.includes(value) && snapshot.includes(value));
	const all = allValues.filter((value) => !disabled.includes(value) || snapshot.includes(value));
	const mode = snapshot.length === all.length || snapshot.length === 0 ? 'two-state' : 'three-state';
	return { mode, all, none };
}

export function brnCheckboxGroupSameValues(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((value, index) => value === b[index]);
}

export function brnCheckboxGroupControls(
	allValues: readonly string[],
	members: readonly BrnCheckboxGroupMemberFacts[],
): string | null {
	const ids = allValues.flatMap((value) =>
		members.filter((member) => member.child && member.value === value).map((member) => member.id),
	);
	return ids.length === 0 ? null : ids.join(SEPARATOR);
}

export function brnCheckboxGroupMarks(facts: BrnCheckboxGroupFacts): BrnCheckboxGroupMarks {
	return {
		disabled: mark(facts.disabled),
		touched: mark(facts.touched),
		dirty: mark(facts.dirty),
		filled: mark(facts.filled),
		focused: mark(facts.focused),
		invalid: mark(facts.invalid),
	};
}
