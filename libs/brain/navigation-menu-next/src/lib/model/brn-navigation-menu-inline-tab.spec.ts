import {
	type BrnNavigationMenuInlineTab,
	type BrnNavigationMenuInlineTabQuery,
	type BrnNavigationMenuReach,
	type BrnNavigationMenuReachEvent,
	type BrnNavigationMenuReachStep,
	brnNavigationMenuInlineTab,
	nextBrnNavigationMenuReach,
} from './brn-navigation-menu-inline-tab';

const reachable: BrnNavigationMenuReach<string> = { kind: 'reachable' };
const passed: BrnNavigationMenuReach<string> = { kind: 'passed', panel: 'one' };
const passedOther: BrnNavigationMenuReach<string> = { kind: 'passed', panel: 'two' };

const outcomes: readonly [BrnNavigationMenuReachEvent<string>, BrnNavigationMenuReachStep<string>][] = [
	[
		{ type: 'panel-passed', panel: 'one' },
		{ state: passed, commands: [], result: null },
	],
	[{ type: 'panel-reentered' }, { state: reachable, commands: [{ type: 'focus-panel-end' }], result: null }],
	[{ type: 'owner-focused' }, { state: reachable, commands: [], result: null }],
	[{ type: 'focus-left-menu' }, { state: reachable, commands: [], result: null }],
];

describe('whether Tab reaches the open inline panel', () => {
	describe.each([reachable, passed, passedOther])('from $kind', (state) => {
		it.each(outcomes)('%o', (event, step) => {
			expect(nextBrnNavigationMenuReach(state, event)).toEqual(step);
		});
	});
});

const query = { shift: false, owner: 'one', panel: ['first', 'last'], between: ['two', 'docs'] };
const browser = { kind: 'browser' } as const;

const tabs: readonly [
	string,
	Partial<BrnNavigationMenuInlineTabQuery<string>> & { from: string },
	BrnNavigationMenuInlineTab<string>,
][] = [
	['the owner enters the panel', { from: 'one' }, { kind: 'focus', target: 'first' }],
	['the end of the panel passes it', { from: 'last' }, { kind: 'pass', target: 'two' }],
	['the end of the panel leaves when nothing stands between', { from: 'last', between: [] }, browser],
	['the owner of an empty panel', { from: 'one', panel: [] }, browser],
	['inside the panel', { from: 'first' }, browser],
	['what stands between', { from: 'docs' }, browser],
	['back from the start of the panel', { from: 'first', shift: true }, { kind: 'focus', target: 'one' }],
	['back from the element after the owner', { from: 'two', shift: true }, { kind: 'reenter' }],
	['back inside the panel', { from: 'last', shift: true }, browser],
	['back from a later element', { from: 'docs', shift: true }, browser],
	['back from the owner', { from: 'one', shift: true }, browser],
];

describe('where Tab goes in an open inline menu', () => {
	it.each(tabs)('%s', (_name, given, expected) => {
		expect(brnNavigationMenuInlineTab({ ...query, ...given })).toEqual(expected);
	});
});
