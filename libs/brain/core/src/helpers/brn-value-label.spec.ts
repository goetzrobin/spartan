import { describe, expect, it } from 'vitest';
import { brnHasNullItemLabel, brnValueLabel, brnValueLabels } from './brn-value-label';

const FLAT = [
	{ value: null, label: 'None' },
	{ value: 'sans', label: 'Sans-serif' },
	{ value: 'sans', label: 'Second' },
	{ value: 'bare', label: null },
];

const GROUPS = [
	{ value: 'fonts', items: [{ value: 'sans', label: 'Sans-serif' }] },
	{
		value: 'sizes',
		items: [
			{ value: null, label: 'No size' },
			{ value: 'large', label: 'Large' },
		],
	},
];

describe('brnValueLabel', () => {
	it('asks itemToStringLabel first, but not for an absent value', () => {
		const asked = (value: unknown): string => `asked ${String(value)}`;
		expect(brnValueLabel('sans', FLAT, asked)).toBe('asked sans');
		expect(brnValueLabel(null, FLAT, asked)).toBe('None');
	});

	it('takes the label of an object value before the label of the items', () => {
		expect(brnValueLabel({ value: 'sans', label: 'Own' }, FLAT, undefined)).toBe('Own');
		expect(brnValueLabel({ value: 'sans', label: 5 }, FLAT, undefined)).toBe('5');
	});

	it('finds the first item of a flat array by the value, or by the value of an object value', () => {
		expect(brnValueLabel('sans', FLAT, undefined)).toBe('Sans-serif');
		expect(brnValueLabel({ value: 'sans', label: null }, FLAT, undefined)).toBe('Sans-serif');
	});

	it('finds an item inside a group, also in a later group', () => {
		expect(brnValueLabel('sans', GROUPS, undefined)).toBe('Sans-serif');
		expect(brnValueLabel('large', GROUPS, undefined)).toBe('Large');
		expect(brnValueLabel(null, GROUPS, undefined)).toBe('No size');
	});

	it('does not take a group for an item', () => {
		expect(brnValueLabel('fonts', GROUPS, undefined)).toBe('fonts');
	});

	it('reads a record by its own keys only', () => {
		const record = { sans: 'Sans-serif', null: 'None' };
		expect(brnValueLabel('sans', record, undefined)).toBe('Sans-serif');
		expect(brnValueLabel(null, record, undefined)).toBe('None');
		expect(brnValueLabel('toString', record, undefined)).toBe('toString');
	});

	it('falls back to the value as text', () => {
		expect(brnValueLabel('mono', FLAT, undefined)).toBe('mono');
		expect(brnValueLabel('bare', FLAT, undefined)).toBe('bare');
		expect(brnValueLabel(42, undefined, undefined)).toBe('42');
		expect(brnValueLabel(true, null, undefined)).toBe('true');
		expect(brnValueLabel(null, undefined, undefined)).toBe('');
		expect(brnValueLabel({ id: 1 }, FLAT, undefined)).toBe('{"id":1}');
	});

	it('joins the labels of several values with a comma', () => {
		expect(brnValueLabels(['sans', 'large'], GROUPS, undefined)).toBe('Sans-serif, Large');
		expect(brnValueLabels([], GROUPS, undefined)).toBe('');
	});
});

describe('brnHasNullItemLabel', () => {
	it('is true for an item without a value that has a label, also inside a group', () => {
		expect(brnHasNullItemLabel(FLAT)).toBe(true);
		expect(brnHasNullItemLabel(GROUPS)).toBe(true);
		expect(brnHasNullItemLabel({ null: 'None' })).toBe(true);
	});

	it('is false without such an item', () => {
		expect(brnHasNullItemLabel([{ value: null, label: null }, 'plain'])).toBe(false);
		expect(brnHasNullItemLabel([{ value: 'fonts', items: [{ value: 'a', label: 'A' }] }])).toBe(false);
		expect(brnHasNullItemLabel({ sans: 'Sans-serif' })).toBe(false);
		expect(brnHasNullItemLabel(undefined)).toBe(false);
		expect(brnHasNullItemLabel(null)).toBe(false);
	});
});
