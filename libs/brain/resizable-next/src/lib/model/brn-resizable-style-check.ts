import type { BrnOrientation } from '@spartan-ng/brain/core';
import { BRN_LAYOUT_TOTAL_TOLERANCE, brnLayoutNumbersEqual } from './brn-resizable-numbers';

export type BrnComputedStyle = Readonly<Record<string, string>>;

export interface BrnStyleViolation {
	readonly property: string;
	readonly found: string;
	readonly needed: string;
}

interface BrnStyleRule {
	readonly property: string;
	readonly needed: string;
	readonly accepts: (value: string) => boolean;
}

const NO_LENGTH = '0px';
const FULL_EXTENT = '100%';
const NO_LIMIT = 'none';
const FLEX_DISPLAYS: readonly string[] = ['flex', 'inline-flex'];

export const BRN_GROUP_STYLE_PROPERTIES: readonly string[] = ['display', 'flex-direction', 'flex-wrap'];

const AXIS_PROPERTIES = {
	horizontal: {
		padding: ['padding-left', 'padding-right'],
		border: ['border-left-width', 'border-right-width'],
		min: 'min-width',
		max: 'max-width',
	},
	vertical: {
		padding: ['padding-top', 'padding-bottom'],
		border: ['border-top-width', 'border-bottom-width'],
		min: 'min-height',
		max: 'max-height',
	},
} as const satisfies Record<BrnOrientation, unknown>;

export const BRN_PANEL_STYLE_PROPERTIES: readonly string[] = [
	'flex-grow',
	'flex-shrink',
	'flex-basis',
	...Object.values(AXIS_PROPERTIES).flatMap((axis) => [...axis.padding, ...axis.border, axis.min, axis.max]),
];

function exactly(property: string, needed: string): BrnStyleRule {
	return { property, needed, accepts: (value) => value === needed };
}

function violationsOf(style: BrnComputedStyle, rules: readonly BrnStyleRule[]): readonly BrnStyleViolation[] {
	return rules.flatMap((rule) => {
		const found = style[rule.property] ?? '';
		return found === '' || rule.accepts(found) ? [] : [{ property: rule.property, found, needed: rule.needed }];
	});
}

export function brnGroupStyleViolations(
	style: BrnComputedStyle,
	orientation: BrnOrientation,
): readonly BrnStyleViolation[] {
	return violationsOf(style, [
		{ property: 'display', needed: 'flex', accepts: (value) => FLEX_DISPLAYS.includes(value) },
		exactly('flex-direction', orientation === 'vertical' ? 'column' : 'row'),
		exactly('flex-wrap', 'nowrap'),
	]);
}

export function brnPanelStyleViolations(
	style: BrnComputedStyle,
	orientation: BrnOrientation,
	size: number,
): readonly BrnStyleViolation[] {
	const axis = AXIS_PROPERTIES[orientation];
	return violationsOf(style, [
		{
			property: 'flex-grow',
			needed: `its size, ${size}`,
			accepts: (value) => brnLayoutNumbersEqual(parseFloat(value), size, BRN_LAYOUT_TOTAL_TOLERANCE),
		},
		exactly('flex-shrink', '1'),
		exactly('flex-basis', NO_LENGTH),
		...axis.padding.map((property) => exactly(property, NO_LENGTH)),
		...axis.border.map((property) => exactly(property, NO_LENGTH)),
		exactly(axis.min, NO_LENGTH),
		{ property: axis.max, needed: FULL_EXTENT, accepts: (value) => value === FULL_EXTENT || value === NO_LIMIT },
	]);
}

export function brnStyleWarning(
	owner: string,
	element: string,
	violations: readonly BrnStyleViolation[],
	advice: string,
): string {
	const found = violations.map((violation) => `${violation.property}: ${violation.found} (needs ${violation.needed})`);
	return `${owner}: ${element} has ${found.join(' and ')}. ${advice}`;
}

export const BRN_GROUP_STYLE_ADVICE =
	'A style on the element overrides the layout style the group sets. ' +
	'Fix: remove it, or put it on a wrapper element around the `brnResizableGroup`.';

export const BRN_PANEL_STYLE_ADVICE =
	'A style on the element overrides the sizing style the panel sets. ' +
	'Fix: move it to an element inside the `brnResizablePanel`.';
