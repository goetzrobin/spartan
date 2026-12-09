import { type BrnSide, type BrnSideSetting, brnPhysicalSide } from './brn-placement';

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
