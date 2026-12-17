import type { BrnOrientation } from '@spartan-ng/brain/core';
import { describe, expect, test } from 'vitest';
import {
	type BrnComputedStyle,
	brnGroupStyleViolations,
	brnPanelStyleViolations,
	type BrnStyleViolation,
	brnStyleWarning,
} from './brn-resizable-style-check';

const GROUP: BrnComputedStyle = { display: 'flex', 'flex-direction': 'row', 'flex-wrap': 'nowrap' };

const PANEL: BrnComputedStyle = {
	'flex-grow': '25',
	'flex-shrink': '1',
	'flex-basis': '0px',
	'padding-left': '0px',
	'padding-right': '0px',
	'padding-top': '0px',
	'padding-bottom': '0px',
	'border-left-width': '0px',
	'border-right-width': '0px',
	'border-top-width': '0px',
	'border-bottom-width': '0px',
	'min-width': '0px',
	'min-height': '0px',
	'max-width': '100%',
	'max-height': '100%',
};

type Row = readonly [string, BrnComputedStyle, BrnOrientation, readonly BrnStyleViolation[]];

describe('group style violations [rrp-65]', () => {
	const rows: readonly Row[] = [
		['the style the group sets', GROUP, 'horizontal', []],
		['inline-flex', { ...GROUP, display: 'inline-flex' }, 'horizontal', []],
		['column for vertical', { ...GROUP, 'flex-direction': 'column' }, 'vertical', []],
		['an unreadable value', { ...GROUP, display: '' }, 'horizontal', []],
		[
			'display: block',
			{ ...GROUP, display: 'block' },
			'horizontal',
			[{ property: 'display', found: 'block', needed: 'flex' }],
		],
		[
			'display: grid',
			{ ...GROUP, display: 'grid' },
			'horizontal',
			[{ property: 'display', found: 'grid', needed: 'flex' }],
		],
		['row for vertical', GROUP, 'vertical', [{ property: 'flex-direction', found: 'row', needed: 'column' }]],
		[
			'row-reverse',
			{ ...GROUP, 'flex-direction': 'row-reverse' },
			'horizontal',
			[{ property: 'flex-direction', found: 'row-reverse', needed: 'row' }],
		],
		[
			'wrap',
			{ ...GROUP, 'flex-wrap': 'wrap' },
			'horizontal',
			[{ property: 'flex-wrap', found: 'wrap', needed: 'nowrap' }],
		],
	];

	test.each(rows)('%s', (_, style, orientation, expected) => {
		expect(brnGroupStyleViolations(style, orientation)).toEqual(expected);
	});
});

describe('panel style violations [rrp-92]', () => {
	const rows: readonly Row[] = [
		['the style the panel sets', PANEL, 'horizontal', []],
		['a grow within tolerance', { ...PANEL, 'flex-grow': '25.04' }, 'horizontal', []],
		[
			'cross-axis padding and border',
			{ ...PANEL, 'padding-top': '8px', 'border-bottom-width': '1px' },
			'horizontal',
			[],
		],
		['cross-axis limits', { ...PANEL, 'min-height': '40px', 'max-height': 'none' }, 'horizontal', []],
		['no max along the axis', { ...PANEL, 'max-width': 'none' }, 'horizontal', []],
		['axis padding when vertical', { ...PANEL, 'padding-left': '8px' }, 'vertical', []],
		[
			'axis padding',
			{ ...PANEL, 'padding-right': '8px' },
			'horizontal',
			[{ property: 'padding-right', found: '8px', needed: '0px' }],
		],
		[
			'axis border when vertical',
			{ ...PANEL, 'border-top-width': '1px' },
			'vertical',
			[{ property: 'border-top-width', found: '1px', needed: '0px' }],
		],
		[
			'flex: 1',
			{ ...PANEL, 'flex-grow': '1', 'flex-basis': '0%' },
			'horizontal',
			[
				{ property: 'flex-grow', found: '1', needed: 'its size, 25' },
				{ property: 'flex-basis', found: '0%', needed: '0px' },
			],
		],
		[
			'flex-shrink: 0',
			{ ...PANEL, 'flex-shrink': '0' },
			'horizontal',
			[{ property: 'flex-shrink', found: '0', needed: '1' }],
		],
		[
			'a minimum along the axis',
			{ ...PANEL, 'min-height': '40px' },
			'vertical',
			[{ property: 'min-height', found: '40px', needed: '0px' }],
		],
		[
			'a maximum along the axis',
			{ ...PANEL, 'max-width': '200px' },
			'horizontal',
			[{ property: 'max-width', found: '200px', needed: '100%' }],
		],
	];

	test.each(rows)('%s', (_, style, orientation, expected) => {
		expect(brnPanelStyleViolations(style, orientation, 25)).toEqual(expected);
	});
});

describe('style warning text', () => {
	test('names the element, each property, the value found and the advice', () => {
		const violations: readonly BrnStyleViolation[] = [
			{ property: 'flex-grow', found: '1', needed: 'its size, 25' },
			{ property: 'flex-basis', found: '0%', needed: '0px' },
		];
		expect(brnStyleWarning('BrnResizablePanel', '<div id="a">', violations, 'Move it.')).toBe(
			'BrnResizablePanel: <div id="a"> has flex-grow: 1 (needs its size, 25) and flex-basis: 0% (needs 0px). Move it.',
		);
	});
});
