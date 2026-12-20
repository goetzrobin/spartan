import type {
	BrnCheckboxGroupChange,
	BrnCheckboxGroupLast,
	BrnCheckboxGroupMemberFacts,
	BrnCheckboxGroupState,
} from './brn-checkbox-group-model';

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

export function brnCheckboxGroupMembers<Member, Cause>(state: BrnCheckboxGroupState<Member, Cause>): readonly Member[] {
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

export interface BrnCheckboxGroupParentPress {
	readonly value: readonly string[];
	readonly allValues: readonly string[];
	readonly disabled: readonly string[];
	readonly last: BrnCheckboxGroupLast;
	readonly forced: boolean;
}

interface Remembered {
	readonly proposed: readonly string[];
	readonly mixed: readonly string[];
}

function sameValues(a: readonly string[], b: readonly string[]): boolean {
	return a === b || (a.length === b.length && a.every((value) => b.includes(value)));
}

function remembered(press: BrnCheckboxGroupParentPress): Remembered {
	const restart: Remembered = { proposed: press.value, mixed: press.value };
	if (press.forced && !brnCheckboxGroupParent(press.value, press.allValues).mixed) return restart;
	const last = press.last;
	switch (last.kind) {
		case 'none': {
			return restart;
		}
		case 'changed': {
			switch (last.stored.kind) {
				case 'unset': {
					return restart;
				}
				case 'set': {
					if (!sameValues(press.value, last.stored.value) && !sameValues(press.value, last.proposed)) return restart;
					return { proposed: retried(last, press.value) ? press.value : last.proposed, mixed: last.mixed };
				}
			}
		}
	}
}

function retried(last: Extract<BrnCheckboxGroupLast, { readonly kind: 'changed' }>, value: readonly string[]): boolean {
	switch (last.origin.kind) {
		case 'child': {
			return false;
		}
		case 'parent': {
			return sameValues(value, last.origin.from);
		}
	}
}

export function brnCheckboxGroupParentChange(press: BrnCheckboxGroupParentPress): BrnCheckboxGroupChange {
	const { proposed, mixed } = remembered(press);
	const enabled = press.allValues.filter((value) => !press.disabled.includes(value));
	const allChecked = enabled.every((value) => proposed.includes(value));
	const restoreMixed =
		!allChecked && !enabled.some((value) => proposed.includes(value)) && enabled.some((value) => mixed.includes(value));
	const next = press.allValues.filter((value) =>
		press.disabled.includes(value)
			? press.value.includes(value)
			: !allChecked && (!restoreMixed || mixed.includes(value)),
	);
	const ordered = next.length === mixed.length && next.every((value) => mixed.includes(value)) ? mixed : next;
	return { proposed: ordered, mixed, origin: { kind: 'parent', from: press.value } };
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
