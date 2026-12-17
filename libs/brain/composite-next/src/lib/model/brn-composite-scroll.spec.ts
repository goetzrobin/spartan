import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, it } from 'vitest';
import type { BrnCompositeOrientation } from './brn-composite-model';
import {
	type BrnCompositeAxisMeasure,
	type BrnCompositeScrollMeasure,
	brnCompositeScrollPosition,
} from './brn-composite-scroll';

interface AxisOverrides {
	readonly scrollSize?: number;
	readonly itemStart?: number;
	readonly itemSize?: number;
	readonly paddingStart?: number;
	readonly paddingEnd?: number;
	readonly marginStart?: number;
	readonly marginEnd?: number;
}

interface Case {
	readonly name: string;
	readonly horizontal?: AxisOverrides;
	readonly vertical?: AxisOverrides;
	readonly direction?: 'ltr' | 'rtl';
	readonly orientation?: BrnCompositeOrientation;
	readonly expected: { readonly left: number; readonly top: number };
}

function axis(overrides: AxisOverrides = {}): BrnCompositeAxisMeasure {
	return {
		scroll: brnPx(100),
		clientSize: brnPx(100),
		scrollSize: brnPx(overrides.scrollSize ?? 300),
		itemStart: brnPx(overrides.itemStart ?? 140),
		itemSize: brnPx(overrides.itemSize ?? 20),
		paddingStart: brnPx(overrides.paddingStart ?? 0),
		paddingEnd: brnPx(overrides.paddingEnd ?? 0),
		marginStart: brnPx(overrides.marginStart ?? 0),
		marginEnd: brnPx(overrides.marginEnd ?? 0),
	};
}

const cases: readonly Case[] = [
	{ name: 'keeps the scroll position when the item is visible', expected: { left: 100, top: 100 } },
	{
		name: 'aligns the right edge with the right scroll margin and padding',
		horizontal: { itemStart: 190, marginEnd: 5, paddingEnd: 10 },
		orientation: 'horizontal',
		expected: { left: 125, top: 100 },
	},
	{
		name: 'aligns the left edge with the left scroll margin and padding',
		horizontal: { itemStart: 90, marginStart: 5, paddingStart: 10 },
		orientation: 'horizontal',
		expected: { left: 75, top: 100 },
	},
	{
		name: 'aligns the left edge when only the left scroll margin overflows in RTL',
		horizontal: { itemStart: 105, marginStart: 20 },
		direction: 'rtl',
		orientation: 'horizontal',
		expected: { left: 85, top: 100 },
	},
	{
		name: 'aligns the right edge when only the right edge overflows in RTL',
		horizontal: { itemStart: 190 },
		direction: 'rtl',
		orientation: 'horizontal',
		expected: { left: 110, top: 100 },
	},
	{
		name: 'aligns the right edge of an item wider than the container in LTR',
		horizontal: { itemStart: 90, itemSize: 150 },
		orientation: 'horizontal',
		expected: { left: 140, top: 100 },
	},
	{
		name: 'aligns the left edge of an item wider than the container in RTL',
		horizontal: { itemStart: 90, itemSize: 150 },
		direction: 'rtl',
		orientation: 'horizontal',
		expected: { left: 90, top: 100 },
	},
	{
		name: 'aligns the top edge with the top scroll margin and padding',
		vertical: { itemStart: 90, marginStart: 5, paddingStart: 10 },
		orientation: 'vertical',
		expected: { left: 100, top: 75 },
	},
	{
		name: 'aligns the bottom edge with the bottom scroll margin and padding',
		vertical: { itemStart: 190, marginEnd: 5, paddingEnd: 10 },
		orientation: 'vertical',
		expected: { left: 100, top: 125 },
	},
	{
		name: 'aligns the top edge of an item taller than the container',
		vertical: { itemStart: 90, itemSize: 150 },
		orientation: 'vertical',
		expected: { left: 100, top: 90 },
	},
	{
		name: 'scrolls both axes when the orientation is both',
		horizontal: { itemStart: 190 },
		vertical: { itemStart: 190 },
		expected: { left: 110, top: 110 },
	},
	{
		name: 'does not scroll horizontally when the orientation is vertical',
		horizontal: { itemStart: 190 },
		vertical: { itemStart: 190 },
		orientation: 'vertical',
		expected: { left: 100, top: 110 },
	},
	{
		name: 'does not scroll vertically when the orientation is horizontal',
		horizontal: { itemStart: 190 },
		vertical: { itemStart: 190 },
		orientation: 'horizontal',
		expected: { left: 110, top: 100 },
	},
	{
		name: 'does not scroll an axis that does not overflow',
		horizontal: { itemStart: 190, scrollSize: 100 },
		vertical: { itemStart: 190, scrollSize: 100 },
		expected: { left: 100, top: 100 },
	},
];

describe('scrollIntoViewIfNeeded [cmp-1]', () => {
	it.each(cases)('$name', ({ horizontal, vertical, direction = 'ltr', orientation = 'both', expected }) => {
		const measure: BrnCompositeScrollMeasure = { horizontal: axis(horizontal), vertical: axis(vertical) };
		expect(brnCompositeScrollPosition(measure, direction, orientation)).toEqual(expected);
	});
});
