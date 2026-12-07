import {
	type BrnNavigationMenuValueCommand,
	type BrnNavigationMenuValueEvent,
	type BrnNavigationMenuValueState,
	nextBrnNavigationMenuValue,
} from './brn-navigation-menu-value';

const products: BrnNavigationMenuValueState = { kind: 'reported', value: 'products' };
const none: BrnNavigationMenuValueState = { kind: 'reported', value: null };

const table: readonly [
	string,
	BrnNavigationMenuValueState,
	BrnNavigationMenuValueEvent,
	unknown,
	readonly BrnNavigationMenuValueCommand[],
][] = [
	[
		'items-ready with a value shows it',
		none,
		{ type: 'items-ready', value: 'docs' },
		'docs',
		[{ type: 'show', value: 'docs' }],
	],
	['items-ready without a value shows nothing', none, { type: 'items-ready', value: null }, null, []],
	[
		'value-input with the reported value does nothing',
		products,
		{ type: 'value-input', value: 'products' },
		'products',
		[],
	],
	[
		'value-input with another value shows it',
		products,
		{ type: 'value-input', value: 'docs' },
		'docs',
		[{ type: 'show', value: 'docs' }],
	],
	[
		'value-input null shows nothing',
		products,
		{ type: 'value-input', value: null },
		null,
		[{ type: 'show', value: null }],
	],
	['shown with the reported value does not emit', products, { type: 'shown', value: 'products' }, 'products', []],
	[
		'shown with another value emits it',
		products,
		{ type: 'shown', value: 'docs' },
		'docs',
		[{ type: 'emit-value', value: 'docs' }],
	],
	[
		'shown null after a value emits null',
		products,
		{ type: 'shown', value: null },
		null,
		[{ type: 'emit-value', value: null }],
	],
	['shown 0 after null emits 0', none, { type: 'shown', value: 0 }, 0, [{ type: 'emit-value', value: 0 }]],
];

describe('nextBrnNavigationMenuValue', () => {
	it.each(table)('%s', (_name, state, event, value, commands) => {
		const step = nextBrnNavigationMenuValue(state, event);
		expect(step.state).toEqual({ kind: 'reported', value });
		expect(step.commands).toEqual(commands);
	});
});
