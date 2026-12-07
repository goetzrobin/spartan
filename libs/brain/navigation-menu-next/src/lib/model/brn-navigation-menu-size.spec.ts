import {
	type BrnNavigationMenuSizeEvent,
	type BrnNavigationMenuSizeState,
	initialBrnNavigationMenuSize,
	nextBrnNavigationMenuSize,
} from './brn-navigation-menu-size';

const unmeasured: BrnNavigationMenuSizeState = { kind: 'unmeasured' };
const wide: BrnNavigationMenuSizeState = { kind: 'measured', width: 300, height: 100 };
const narrow: BrnNavigationMenuSizeState = { kind: 'measured', width: 200, height: 50 };

const table: readonly [string, BrnNavigationMenuSizeState, BrnNavigationMenuSizeEvent, BrnNavigationMenuSizeState][] = [
	[
		'unmeasured, viewport-measured with an area takes the size',
		unmeasured,
		{ type: 'viewport-measured', width: 300, height: 100 },
		wide,
	],
	[
		'unmeasured, viewport-measured without a width stays unmeasured',
		unmeasured,
		{ type: 'viewport-measured', width: 0, height: 100 },
		unmeasured,
	],
	[
		'unmeasured, viewport-measured without a height stays unmeasured',
		unmeasured,
		{ type: 'viewport-measured', width: 300, height: 0 },
		unmeasured,
	],
	['unmeasured, viewport-detached stays unmeasured', unmeasured, { type: 'viewport-detached' }, unmeasured],
	[
		'measured, viewport-measured with another area takes the new size',
		wide,
		{ type: 'viewport-measured', width: 200, height: 50 },
		narrow,
	],
	[
		'measured, viewport-measured with the same size keeps the state',
		wide,
		{ type: 'viewport-measured', width: 300, height: 100 },
		wide,
	],
	[
		'measured, viewport-measured at zero keeps the last size',
		wide,
		{ type: 'viewport-measured', width: 0, height: 0 },
		wide,
	],
	[
		'measured, viewport-measured without a height keeps the last size',
		wide,
		{ type: 'viewport-measured', width: 300, height: 0 },
		wide,
	],
	['measured, viewport-detached forgets the size', wide, { type: 'viewport-detached' }, unmeasured],
];

describe('nextBrnNavigationMenuSize', () => {
	it('starts unmeasured', () => {
		expect(initialBrnNavigationMenuSize()).toEqual(unmeasured);
	});

	it.each(table)('%s', (_name, state, event, expected) => {
		expect(nextBrnNavigationMenuSize(state, event)).toEqual(expected);
	});

	it('returns the same state object when a measurement changes nothing', () => {
		expect(nextBrnNavigationMenuSize(wide, { type: 'viewport-measured', width: 300, height: 100 })).toBe(wide);
		expect(nextBrnNavigationMenuSize(wide, { type: 'viewport-measured', width: 0, height: 0 })).toBe(wide);
	});

	it('has a row for every state and event', () => {
		const pairs = new Set(table.map(([, state, event]) => `${state.kind}×${event.type}`));
		expect([...pairs].sort()).toEqual(
			[
				'measured×viewport-detached',
				'measured×viewport-measured',
				'unmeasured×viewport-detached',
				'unmeasured×viewport-measured',
			].sort(),
		);
	});
});
