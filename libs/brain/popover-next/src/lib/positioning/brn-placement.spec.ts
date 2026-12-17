import { type BrnSide, type BrnSideSetting, brnPhysicalSide, brnRenderedSide } from './brn-placement';

const SIDES: readonly BrnSide[] = ['top', 'right', 'bottom', 'left'];

const table: Record<BrnSideSetting, { readonly ltr: BrnSide; readonly rtl: BrnSide }> = {
	top: { ltr: 'top', rtl: 'top' },
	right: { ltr: 'right', rtl: 'right' },
	bottom: { ltr: 'bottom', rtl: 'bottom' },
	left: { ltr: 'left', rtl: 'left' },
	'inline-start': { ltr: 'left', rtl: 'right' },
	'inline-end': { ltr: 'right', rtl: 'left' },
};

describe('brnPhysicalSide', () => {
	it.each(Object.keys(table) as BrnSideSetting[])(
		'%s: a physical side stays, a logical one follows the direction [ng-32]',
		(side) => {
			expect({ ltr: brnPhysicalSide(side, false), rtl: brnPhysicalSide(side, true) }).toEqual(table[side]);
		},
	);
});

const rendered: Record<
	BrnSideSetting,
	{ readonly ltr: readonly BrnSideSetting[]; readonly rtl: readonly BrnSideSetting[] }
> = {
	top: { ltr: SIDES, rtl: SIDES },
	right: { ltr: SIDES, rtl: SIDES },
	bottom: { ltr: SIDES, rtl: SIDES },
	left: { ltr: SIDES, rtl: SIDES },
	'inline-start': {
		ltr: ['top', 'inline-end', 'bottom', 'inline-start'],
		rtl: ['top', 'inline-start', 'bottom', 'inline-end'],
	},
	'inline-end': {
		ltr: ['top', 'inline-end', 'bottom', 'inline-start'],
		rtl: ['top', 'inline-start', 'bottom', 'inline-end'],
	},
};

describe('brnRenderedSide', () => {
	it.each(Object.keys(rendered) as BrnSideSetting[])(
		'%s: names each placed side as Base UI does, logically only when a logical side was asked for [ng-32]',
		(requested) => {
			expect({
				ltr: SIDES.map((side) => brnRenderedSide(side, { requested, rtl: false })),
				rtl: SIDES.map((side) => brnRenderedSide(side, { requested, rtl: true })),
			}).toEqual(rendered[requested]);
		},
	);
});
