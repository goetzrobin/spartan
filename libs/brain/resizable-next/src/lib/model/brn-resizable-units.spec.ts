import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, test } from 'vitest';
import { brnParseSize, type BrnSizeContext, brnSizeToPercent, brnSizeToPixels } from './brn-resizable-units';

const context: BrnSizeContext = {
	groupSize: brnPx(800),
	fontSize: brnPx(20),
	rootFontSize: brnPx(16),
	viewportWidth: brnPx(1000),
	viewportHeight: brnPx(500),
};

describe('parseSizeAndUnit', () => {
	test('% units without a unit [rrp-134]', () => {
		expect(brnParseSize('50')).toEqual({ value: 50, unit: '%' });
	});

	test('px units [rrp-135]', () => {
		expect(brnParseSize(50)).toEqual({ value: 50, unit: 'px' });
	});

	test('% units [rrp-136]', () => {
		expect(brnParseSize('50%')).toEqual({ value: 50, unit: '%' });
	});

	test('px units [rrp-137]', () => {
		expect(brnParseSize('50px')).toEqual({ value: 50, unit: 'px' });
	});

	test('rem units [rrp-138]', () => {
		expect(brnParseSize('50rem')).toEqual({ value: 50, unit: 'rem' });
	});

	test('em units [rrp-139]', () => {
		expect(brnParseSize('50em')).toEqual({ value: 50, unit: 'em' });
	});

	test('vh units [rrp-140]', () => {
		expect(brnParseSize('50vh')).toEqual({ value: 50, unit: 'vh' });
	});

	test('vw units [rrp-141]', () => {
		expect(brnParseSize('50vw')).toEqual({ value: 50, unit: 'vw' });
	});
});

describe('sizeStyleToPixels', () => {
	test('% units without a unit [rrp-142]', () => {
		expect(brnSizeToPixels('100', context)).toBe(800);
		expect(brnSizeToPixels('50', context)).toBe(400);
		expect(brnSizeToPixels('0', context)).toBe(0);
	});

	test('px units [rrp-143]', () => {
		expect(brnSizeToPixels(800, context)).toBe(800);
		expect(brnSizeToPixels(400, context)).toBe(400);
		expect(brnSizeToPixels(0, context)).toBe(0);
	});

	test('% units [rrp-144]', () => {
		expect(brnSizeToPixels('100%', context)).toBe(800);
		expect(brnSizeToPixels('50%', context)).toBe(400);
		expect(brnSizeToPixels('0%', context)).toBe(0);
	});

	test('px units [rrp-145]', () => {
		expect(brnSizeToPixels('800px', context)).toBe(800);
		expect(brnSizeToPixels('400px', context)).toBe(400);
		expect(brnSizeToPixels('0px', context)).toBe(0);
	});

	test('rem units [rrp-146]', () => {
		expect(brnSizeToPixels('10rem', context)).toBe(160);
	});

	test('em units [rrp-147]', () => {
		expect(brnSizeToPixels('10em', context)).toBe(200);
	});

	test('vh units [rrp-148]', () => {
		expect(brnSizeToPixels('10vh', context)).toBe(50);
	});

	test('vw units [rrp-149]', () => {
		expect(brnSizeToPixels('10vw', context)).toBe(100);
	});

	test('converts any unit to a percentage of the group', () => {
		expect(brnSizeToPercent('200px', context)).toBe(25);
		expect(brnSizeToPercent(200, context)).toBe(25);
		expect(brnSizeToPercent('30', context)).toBe(30);
		expect(brnSizeToPercent('200px', { ...context, groupSize: brnPx(0) })).toBe(0);
	});
});
