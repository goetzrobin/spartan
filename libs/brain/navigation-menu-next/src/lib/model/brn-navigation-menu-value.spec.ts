import {
	type BrnNavigationMenuValueCommand,
	type BrnNavigationMenuValueContext,
	type BrnNavigationMenuValueEvent,
	type BrnNavigationMenuValueState,
	nextBrnNavigationMenuValue,
} from './brn-navigation-menu-value';

const products: BrnNavigationMenuValueState = { kind: 'reported', value: 'products' };
const none: BrnNavigationMenuValueState = { kind: 'reported', value: null };
const wantsDocs: BrnNavigationMenuValueState = { kind: 'requested', value: 'docs' };
const free: BrnNavigationMenuValueContext = { controlled: false };
const bound: BrnNavigationMenuValueContext = { controlled: true };

const table: readonly [
	string,
	BrnNavigationMenuValueState,
	BrnNavigationMenuValueEvent,
	BrnNavigationMenuValueContext,
	BrnNavigationMenuValueState,
	readonly BrnNavigationMenuValueCommand[],
][] = [
	[
		'reported, items-ready uncontrolled requests the default value',
		none,
		{ type: 'items-ready', value: null, defaultValue: 'docs' },
		free,
		wantsDocs,
		[{ type: 'show', value: 'docs' }],
	],
	[
		'reported, items-ready controlled requests the bound value and ignores the default',
		none,
		{ type: 'items-ready', value: 'docs', defaultValue: 'products' },
		bound,
		wantsDocs,
		[{ type: 'show', value: 'docs' }],
	],
	[
		'reported, items-ready controlled with null stays closed even with a default value',
		none,
		{ type: 'items-ready', value: null, defaultValue: 'products' },
		bound,
		none,
		[],
	],
	[
		'reported, items-ready uncontrolled without a default shows nothing',
		none,
		{ type: 'items-ready', value: null, defaultValue: null },
		free,
		none,
		[],
	],
	[
		'reported, value-input with the reported value does nothing',
		products,
		{ type: 'value-input', value: 'products' },
		bound,
		products,
		[],
	],
	[
		'reported, value-input with another value requests it',
		products,
		{ type: 'value-input', value: 'docs' },
		bound,
		wantsDocs,
		[{ type: 'show', value: 'docs' }],
	],
	[
		'reported, value-input null requests closing',
		products,
		{ type: 'value-input', value: null },
		bound,
		{ kind: 'requested', value: null },
		[{ type: 'show', value: null }],
	],
	[
		'reported, shown with the reported value does not emit',
		products,
		{ type: 'shown', value: 'products' },
		free,
		products,
		[],
	],
	[
		'reported, shown with another value reports and emits it',
		products,
		{ type: 'shown', value: 'docs' },
		free,
		{ kind: 'reported', value: 'docs' },
		[{ type: 'emit-value', value: 'docs' }],
	],
	[
		'reported, shown 0 after null emits 0',
		none,
		{ type: 'shown', value: 0 },
		free,
		{ kind: 'reported', value: 0 },
		[{ type: 'emit-value', value: 0 }],
	],
	[
		'reported, show-settled after the shown event changes nothing',
		products,
		{ type: 'show-settled', value: 'docs', shown: 'products' },
		free,
		products,
		[],
	],
	[
		'requested, items-ready requests the initial value again',
		wantsDocs,
		{ type: 'items-ready', value: null, defaultValue: 'products' },
		free,
		{ kind: 'requested', value: 'products' },
		[{ type: 'show', value: 'products' }],
	],
	[
		'requested, items-ready controlled with null reports nothing shown',
		wantsDocs,
		{ type: 'items-ready', value: null, defaultValue: 'products' },
		bound,
		none,
		[],
	],
	[
		'requested, value-input with the requested value does nothing',
		wantsDocs,
		{ type: 'value-input', value: 'docs' },
		bound,
		wantsDocs,
		[],
	],
	[
		'requested, value-input with another value requests that instead',
		wantsDocs,
		{ type: 'value-input', value: 'products' },
		bound,
		{ kind: 'requested', value: 'products' },
		[{ type: 'show', value: 'products' }],
	],
	[
		'requested, shown with the requested value reports it without emitting',
		wantsDocs,
		{ type: 'shown', value: 'docs' },
		free,
		{ kind: 'reported', value: 'docs' },
		[],
	],
	[
		'requested, shown with another value reports and emits it',
		wantsDocs,
		{ type: 'shown', value: 'products' },
		free,
		products,
		[{ type: 'emit-value', value: 'products' }],
	],
	[
		'requested, show-settled for the request reports what is shown without emitting',
		wantsDocs,
		{ type: 'show-settled', value: 'docs', shown: null },
		bound,
		none,
		[],
	],
	[
		'requested, show-settled with the requested value already shown reports it without emitting',
		wantsDocs,
		{ type: 'show-settled', value: 'docs', shown: 'docs' },
		bound,
		{ kind: 'reported', value: 'docs' },
		[],
	],
	[
		'requested, show-unmatched for the request reports what is still shown without emitting',
		wantsDocs,
		{ type: 'show-unmatched', value: 'docs', shown: 'products' },
		bound,
		products,
		[],
	],
	[
		'requested, show-unmatched for an older request keeps waiting',
		wantsDocs,
		{ type: 'show-unmatched', value: 'products', shown: null },
		bound,
		wantsDocs,
		[],
	],
	[
		'reported, show-unmatched for an older request changes nothing',
		products,
		{ type: 'show-unmatched', value: 'docs', shown: 'products' },
		free,
		products,
		[],
	],
	[
		'requested, show-settled for an older request keeps waiting',
		wantsDocs,
		{ type: 'show-settled', value: 'products', shown: null },
		bound,
		wantsDocs,
		[],
	],
];

describe('nextBrnNavigationMenuValue', () => {
	it.each(table)('%s', (_name, state, event, context, next, commands) => {
		const step = nextBrnNavigationMenuValue(state, event, context);
		expect(step.state).toEqual(next);
		expect(step.commands).toEqual(commands);
	});
});
