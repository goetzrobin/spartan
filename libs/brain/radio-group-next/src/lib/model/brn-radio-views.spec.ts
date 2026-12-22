import { brnControlValidity } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import type { BrnRadioState } from './brn-radio-model';
import {
	type BrnRadioControlFacts,
	brnRadioEndingStyle,
	brnRadioGroupFilled,
	brnRadioGroupMarks,
	brnRadioMarks,
	brnRadioSerializedValue,
	brnRadioStandaloneChecked,
	brnRadioStartingStyle,
	brnRadioTabIndex,
} from './brn-radio-views';

const NONE: BrnRadioControlFacts = {
	disabled: false,
	readonly: false,
	required: false,
	touched: false,
	dirty: false,
	filled: false,
	focused: false,
	focusVisible: false,
	validity: 'none',
};
const ALL: BrnRadioControlFacts = {
	disabled: true,
	readonly: true,
	required: true,
	touched: true,
	dirty: true,
	filled: true,
	focused: true,
	focusVisible: true,
	validity: 'invalid',
};

function phase(
	kind: 'configuring' | 'unchecked' | 'entering' | 'checked' | 'leaving',
): BrnRadioState<string, string, string> {
	return { kind, change: 0, disabled: false, itemDisabled: false, indicators: [], presences: [], buttons: [] };
}

describe('radio views', () => {
	it('marks nothing for a control with no facts', () => {
		expect(Object.values(brnRadioGroupMarks(NONE)).every((mark) => mark === null)).toBe(true);
	});

	it('marks every fact with an empty attribute, and the spartan invalid mark with "true"', () => {
		expect(brnRadioGroupMarks(ALL)).toEqual({
			disabled: '',
			readonly: '',
			required: '',
			touched: '',
			dirty: '',
			filled: '',
			focused: '',
			focusVisible: '',
			invalid: '',
			spartanInvalid: 'true',
		});
	});

	it('marks a radio checked or unchecked, never both', () => {
		expect(brnRadioMarks(true, NONE)).toMatchObject({ state: 'checked', checked: '', unchecked: null });
		expect(brnRadioMarks(false, NONE)).toMatchObject({ state: 'unchecked', checked: null, unchecked: '' });
	});

	it('marks a radio valid or invalid, never both', () => {
		const marksOf = (validity: BrnRadioControlFacts['validity']) => {
			const { valid, invalid, spartanInvalid } = brnRadioMarks(true, { ...NONE, validity });
			return [valid, invalid, spartanInvalid];
		};
		expect(marksOf('none')).toEqual([null, null, null]);
		expect(marksOf('valid')).toEqual(['', null, null]);
		expect(marksOf('invalid')).toEqual([null, '', 'true']);
	});

	it('is invalid before it is valid, and shows no validity before a validation', () => {
		expect([null, true, false].map((valid) => brnControlValidity(valid, false))).toEqual(['none', 'valid', 'none']);
		expect([null, true, false].map((valid) => brnControlValidity(valid, true))).toEqual([
			'invalid',
			'invalid',
			'invalid',
		]);
	});

	it('counts a group as filled unless its value is null or undefined', () => {
		expect([undefined, null, '', 0, false, 'a'].map(brnRadioGroupFilled)).toEqual([
			false,
			false,
			true,
			true,
			true,
			true,
		]);
	});

	it('checks a radio outside a group only when its value is the empty string', () => {
		expect(['', 'a', null, undefined, 0].map(brnRadioStandaloneChecked)).toEqual([true, false, false, false, false]);
	});

	it('serializes the value of the hidden input as Base UI does', () => {
		const circular: Record<string, unknown> = {};
		circular['self'] = circular;
		expect(brnRadioSerializedValue(null)).toBe('');
		expect(brnRadioSerializedValue(undefined)).toBe('');
		expect(brnRadioSerializedValue('a')).toBe('a');
		expect(brnRadioSerializedValue(1)).toBe('1');
		expect(brnRadioSerializedValue({ id: 1 })).toBe('{"id":1}');
		expect(brnRadioSerializedValue(circular)).toBe('[object Object]');
		expect(brnRadioSerializedValue(Symbol.iterator)).toBe('Symbol(Symbol.iterator)');
	});

	it('lets the tabIndex input win, then the composite, then the disabled state', () => {
		expect(brnRadioTabIndex(0, -1, true)).toBe(0);
		expect(brnRadioTabIndex(null, -1, false)).toBe(-1);
		expect(brnRadioTabIndex(null, 0, true)).toBe(0);
		expect(brnRadioTabIndex(null, null, true)).toBe(-1);
		expect(brnRadioTabIndex(null, null, false)).toBeNull();
	});

	it('shows the starting style only while entering and the ending style only while leaving', () => {
		const kinds = ['configuring', 'unchecked', 'entering', 'checked', 'leaving'] as const;
		expect(kinds.map((kind) => brnRadioStartingStyle(phase(kind)))).toEqual([null, null, '', null, null]);
		expect(kinds.map((kind) => brnRadioEndingStyle(phase(kind)))).toEqual([null, null, null, null, '']);
		expect(brnRadioStartingStyle({ kind: 'destroyed' })).toBeNull();
		expect(brnRadioEndingStyle({ kind: 'destroyed' })).toBeNull();
	});
});
