import { describe, expect, it } from 'vitest';
import {
	brnCheckboxAriaChecked,
	brnCheckboxDataState,
	brnCheckboxFilled,
	brnCheckboxGovernance,
	brnCheckboxGroupValue,
	brnCheckboxInputValue,
	brnCheckboxMarks,
	brnCheckboxMixed,
	brnCheckboxRole,
	brnCheckboxShown,
	brnCheckboxSubmission,
	brnCheckboxTabIndex,
	type BrnCheckboxFacts,
} from './brn-checkbox-views';

const facts: BrnCheckboxFacts = {
	checked: false,
	indeterminate: false,
	disabled: false,
	readonly: false,
	required: false,
	touched: false,
	dirty: false,
	filled: false,
	focused: false,
	focusVisible: false,
	valid: false,
	invalid: false,
};

describe('checkbox views', () => {
	it('shows indeterminate before checked', () => {
		expect(brnCheckboxDataState(false, false)).toBe('unchecked');
		expect(brnCheckboxDataState(true, false)).toBe('checked');
		expect(brnCheckboxDataState(true, true)).toBe('indeterminate');
		expect(brnCheckboxAriaChecked(false, false)).toBe('false');
		expect(brnCheckboxAriaChecked(true, false)).toBe('true');
		expect(brnCheckboxAriaChecked(false, true)).toBe('mixed');
		expect(brnCheckboxShown(false, false)).toBe(false);
		expect(brnCheckboxShown(true, false)).toBe(true);
		expect(brnCheckboxShown(false, true)).toBe(true);
	});

	it('marks one of checked, unchecked and indeterminate', () => {
		expect(brnCheckboxMarks(facts)).toMatchObject({
			state: 'unchecked',
			unchecked: '',
			checked: null,
			indeterminate: null,
		});
		expect(brnCheckboxMarks({ ...facts, checked: true })).toMatchObject({ checked: '', unchecked: null });
		expect(brnCheckboxMarks({ ...facts, checked: true, indeterminate: true })).toMatchObject({
			state: 'indeterminate',
			indeterminate: '',
			checked: null,
			unchecked: null,
		});
		expect(brnCheckboxMarks({ ...facts, invalid: true, disabled: true, filled: true })).toMatchObject({
			invalid: '',
			spartanInvalid: 'true',
			disabled: '',
			filled: '',
			readonly: null,
		});
	});

	it('marks valid only while the checkbox is not invalid', () => {
		expect(brnCheckboxMarks(facts)).toMatchObject({ valid: null, invalid: null });
		expect(brnCheckboxMarks({ ...facts, valid: true })).toMatchObject({ valid: '', invalid: null });
		expect(brnCheckboxMarks({ ...facts, valid: true, invalid: true })).toMatchObject({ valid: null, invalid: '' });
	});

	it('gives a checkbox its role in a group', () => {
		const grouped = { grouped: true, groupHasAllValues: true, parent: false, value: 'a' as string | null };
		expect(brnCheckboxRole({ ...grouped, grouped: false })).toEqual({ kind: 'standalone' });
		expect(brnCheckboxRole(grouped)).toEqual({ kind: 'child', value: 'a' });
		expect(brnCheckboxRole({ ...grouped, value: '' })).toEqual({ kind: 'child', value: '' });
		expect(brnCheckboxRole({ ...grouped, value: null })).toEqual({ kind: 'standalone' });
		expect(brnCheckboxRole({ ...grouped, parent: true })).toEqual({ kind: 'parent' });
		expect(brnCheckboxRole({ ...grouped, parent: true, groupHasAllValues: false })).toEqual({ kind: 'standalone' });
		expect(brnCheckboxGroupValue('a', 'n')).toBe('a');
		expect(brnCheckboxGroupValue(null, 'n')).toBe('n');
		expect(brnCheckboxGroupValue(null, null)).toBeNull();
	});

	it('takes the checked state of a grouped checkbox from the group', () => {
		const group = { value: ['a'], parentChecked: false, parentMixed: true, filled: true };
		expect(brnCheckboxGovernance({ kind: 'child', value: 'a' }, null)).toEqual({ kind: 'own' });
		expect(brnCheckboxGovernance({ kind: 'standalone' }, group)).toEqual({ kind: 'own' });
		expect(brnCheckboxGovernance({ kind: 'child', value: 'a' }, group)).toEqual({
			kind: 'governed',
			value: true,
			locked: false,
		});
		expect(brnCheckboxGovernance({ kind: 'child', value: 'b' }, group)).toEqual({
			kind: 'governed',
			value: false,
			locked: false,
		});
		expect(brnCheckboxGovernance({ kind: 'parent' }, group)).toEqual({ kind: 'governed', value: false, locked: false });
		expect(brnCheckboxMixed({ kind: 'parent' }, group)).toBe(true);
		expect(brnCheckboxMixed({ kind: 'child', value: 'a' }, group)).toBe(false);
		expect(brnCheckboxMixed({ kind: 'parent' }, null)).toBe(false);
		expect(brnCheckboxFilled(false, group)).toBe(true);
		expect(brnCheckboxFilled(true, { ...group, filled: false })).toBe(false);
		expect(brnCheckboxFilled(true, null)).toBe(true);
	});

	it('submits an unchecked value only for a named, unchecked checkbox outside a group', () => {
		const base = {
			checked: false,
			role: { kind: 'standalone' },
			grouped: false,
			name: 'n',
			uncheckedValue: 'off',
		} as const;
		expect(brnCheckboxSubmission(base)).toEqual({ kind: 'unchecked', name: 'n', value: 'off' });
		expect(brnCheckboxSubmission({ ...base, checked: true })).toEqual({ kind: 'native' });
		expect(brnCheckboxSubmission({ ...base, grouped: true })).toEqual({ kind: 'native' });
		expect(brnCheckboxSubmission({ ...base, role: { kind: 'parent' } })).toEqual({ kind: 'native' });
		expect(brnCheckboxSubmission({ ...base, name: null })).toEqual({ kind: 'native' });
		expect(brnCheckboxSubmission({ ...base, name: '' })).toEqual({ kind: 'native' });
		expect(brnCheckboxSubmission({ ...base, uncheckedValue: null })).toEqual({ kind: 'native' });
	});

	it('gives the hidden input its value and the button its tab index', () => {
		expect(brnCheckboxInputValue(null, false, true)).toBeNull();
		expect(brnCheckboxInputValue('a', false, false)).toBe('a');
		expect(brnCheckboxInputValue('a', true, true)).toBe('a');
		expect(brnCheckboxInputValue('a', true, false)).toBe('');
		expect(brnCheckboxTabIndex(false, 3)).toBe(3);
		expect(brnCheckboxTabIndex(true, 3)).toBe(-1);
	});
});
