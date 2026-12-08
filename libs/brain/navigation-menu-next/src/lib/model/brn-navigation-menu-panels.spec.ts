import {
	type BrnNavigationMenuPanelsEvent,
	type BrnNavigationMenuPanelsState,
	type BrnNavigationMenuPanelsStep,
	brnNavigationMenuLeavingPanels,
	brnNavigationMenuPanelPhase,
	initialBrnNavigationMenuPanels,
	nextBrnNavigationMenuPanels,
	startBrnNavigationMenuPanels,
} from './brn-navigation-menu-panels';

type Panel = 'a' | 'b' | 'c';
type State = BrnNavigationMenuPanelsState<Panel>;
type Event = BrnNavigationMenuPanelsEvent<Panel>;
type Step = BrnNavigationMenuPanelsStep<Panel>;

const unrendered: State = { changes: 0, entering: { kind: 'unrendered' }, leaving: [] };
const mountedA: State = { changes: 1, entering: { kind: 'mounted-open', panel: 'a' }, leaving: [] };
const still: State = { changes: 0, entering: { kind: 'settled' }, leaving: [] };
const shownA: State = { changes: 1, entering: { kind: 'settled' }, leaving: [] };
const startingB: State = {
	changes: 2,
	entering: { kind: 'starting', panel: 'b', change: 2 },
	leaving: [{ panel: 'a', change: 2 }],
};
const returningA: State = {
	changes: 3,
	entering: { kind: 'returning', panel: 'a', change: 3 },
	leaving: [{ panel: 'b', change: 3 }],
};

const same = (state: State): Step => ({ state, commands: [], removed: [] });

const table: readonly [string, State, Event, Step][] = [
	[
		'unrendered, menu-rendered is settled',
		unrendered,
		{ type: 'menu-rendered' },
		same({ ...unrendered, entering: { kind: 'settled' } }),
	],
	[
		'unrendered, shown-changed mounts the panel open, with no starting phase',
		unrendered,
		{ type: 'shown-changed', from: null, to: 'a' },
		same(mountedA),
	],
	[
		'unrendered, first-frame-painted changes nothing',
		unrendered,
		{ type: 'first-frame-painted', change: 0 },
		same(unrendered),
	],
	['unrendered, leave-finished changes nothing', unrendered, { type: 'leave-finished', change: 0 }, same(unrendered)],
	[
		'unrendered, leave-interrupted changes nothing',
		unrendered,
		{ type: 'leave-interrupted', change: 0 },
		same(unrendered),
	],
	['unrendered, viewport-detached changes nothing', unrendered, { type: 'viewport-detached' }, same(unrendered)],
	[
		'mounted-open, menu-rendered is settled with the panel shown',
		mountedA,
		{ type: 'menu-rendered' },
		same({ ...mountedA, entering: { kind: 'settled' } }),
	],
	[
		'mounted-open, shown-changed before the first render mounts the new panel open and drops the old one',
		mountedA,
		{ type: 'shown-changed', from: 'a', to: 'b' },
		same({ changes: 2, entering: { kind: 'mounted-open', panel: 'b' }, leaving: [] }),
	],
	[
		'mounted-open, shown-changed to nothing before the first render is unrendered',
		mountedA,
		{ type: 'shown-changed', from: 'a', to: null },
		same({ changes: 2, entering: { kind: 'unrendered' }, leaving: [] }),
	],
	[
		'mounted-open, first-frame-painted changes nothing',
		mountedA,
		{ type: 'first-frame-painted', change: 1 },
		same(mountedA),
	],
	['mounted-open, leave-finished changes nothing', mountedA, { type: 'leave-finished', change: 1 }, same(mountedA)],
	[
		'mounted-open, leave-interrupted changes nothing',
		mountedA,
		{ type: 'leave-interrupted', change: 1 },
		same(mountedA),
	],
	[
		'mounted-open, viewport-detached is unrendered',
		mountedA,
		{ type: 'viewport-detached' },
		same({ changes: 1, entering: { kind: 'unrendered' }, leaving: [] }),
	],
	['settled, menu-rendered changes nothing', shownA, { type: 'menu-rendered' }, same(shownA)],
	[
		'settled, shown-changed from nothing starts the new panel',
		still,
		{ type: 'shown-changed', from: null, to: 'a' },
		{
			state: { changes: 1, entering: { kind: 'starting', panel: 'a', change: 1 }, leaving: [] },
			commands: [{ type: 'await-first-frame', change: 1 }],
			removed: [],
		},
	],
	[
		'settled, shown-changed to another panel starts it and keeps the old one leaving',
		shownA,
		{ type: 'shown-changed', from: 'a', to: 'b' },
		{
			state: startingB,
			commands: [
				{ type: 'await-first-frame', change: 2 },
				{ type: 'await-leave', panel: 'a', change: 2 },
			],
			removed: [],
		},
	],
	[
		'settled, shown-changed to nothing keeps the closing panel leaving',
		shownA,
		{ type: 'shown-changed', from: 'a', to: null },
		{
			state: { changes: 2, entering: { kind: 'settled' }, leaving: [{ panel: 'a', change: 2 }] },
			commands: [{ type: 'await-leave', panel: 'a', change: 2 }],
			removed: [],
		},
	],
	[
		'settled, shown-changed to the panel already shown changes nothing',
		shownA,
		{ type: 'shown-changed', from: 'a', to: 'a' },
		same(shownA),
	],
	['settled, first-frame-painted changes nothing', shownA, { type: 'first-frame-painted', change: 1 }, same(shownA)],
	[
		'settled, leave-interrupted of no leaving panel changes nothing',
		shownA,
		{ type: 'leave-interrupted', change: 1 },
		same(shownA),
	],
	[
		'settled, leave-finished of no leaving panel changes nothing',
		shownA,
		{ type: 'leave-finished', change: 1 },
		same(shownA),
	],
	['settled, viewport-detached keeps the change count', shownA, { type: 'viewport-detached' }, same(shownA)],
	['starting, menu-rendered changes nothing', startingB, { type: 'menu-rendered' }, same(startingB)],
	[
		'starting, shown-changed back to the leaving panel takes it out of the leaving list as returning',
		startingB,
		{ type: 'shown-changed', from: 'b', to: 'a' },
		{
			state: returningA,
			commands: [
				{ type: 'await-first-frame', change: 3 },
				{ type: 'await-leave', panel: 'b', change: 3 },
			],
			removed: [],
		},
	],
	[
		'starting, shown-changed to a third panel keeps both earlier panels leaving',
		startingB,
		{ type: 'shown-changed', from: 'b', to: 'c' },
		{
			state: {
				changes: 3,
				entering: { kind: 'starting', panel: 'c', change: 3 },
				leaving: [
					{ panel: 'a', change: 2 },
					{ panel: 'b', change: 3 },
				],
			},
			commands: [
				{ type: 'await-first-frame', change: 3 },
				{ type: 'await-leave', panel: 'b', change: 3 },
			],
			removed: [],
		},
	],
	[
		'starting, first-frame-painted of its change settles the panel',
		startingB,
		{ type: 'first-frame-painted', change: 2 },
		same({ ...startingB, entering: { kind: 'settled' } }),
	],
	[
		'starting, first-frame-painted of an older change is ignored',
		startingB,
		{ type: 'first-frame-painted', change: 1 },
		same(startingB),
	],
	[
		"starting, leave-interrupted waits once more for the leaving panel's current animations",
		startingB,
		{ type: 'leave-interrupted', change: 2 },
		{ state: startingB, commands: [{ type: 'await-leave-animations', panel: 'a', change: 2 }], removed: [] },
	],
	[
		'starting, leave-interrupted of an older change changes nothing',
		startingB,
		{ type: 'leave-interrupted', change: 1 },
		same(startingB),
	],
	[
		'starting, leave-finished removes the panel that left with that change and reports it',
		startingB,
		{ type: 'leave-finished', change: 2 },
		{ state: { ...startingB, leaving: [] }, commands: [], removed: ['a'] },
	],
	[
		'starting, viewport-detached drops every panel, reports the leaving ones and keeps the change count',
		startingB,
		{ type: 'viewport-detached' },
		{ state: { changes: 2, entering: { kind: 'settled' }, leaving: [] }, commands: [], removed: ['a'] },
	],
	['returning, menu-rendered changes nothing', returningA, { type: 'menu-rendered' }, same(returningA)],
	[
		'returning, shown-changed to a third panel starts it and keeps both earlier panels leaving',
		returningA,
		{ type: 'shown-changed', from: 'a', to: 'c' },
		{
			state: {
				changes: 4,
				entering: { kind: 'starting', panel: 'c', change: 4 },
				leaving: [
					{ panel: 'b', change: 3 },
					{ panel: 'a', change: 4 },
				],
			},
			commands: [
				{ type: 'await-first-frame', change: 4 },
				{ type: 'await-leave', panel: 'a', change: 4 },
			],
			removed: [],
		},
	],
	[
		'returning, first-frame-painted of its change settles the panel',
		returningA,
		{ type: 'first-frame-painted', change: 3 },
		same({ ...returningA, entering: { kind: 'settled' } }),
	],
	[
		'returning, leave-interrupted of the change that took it out changes nothing',
		returningA,
		{ type: 'leave-interrupted', change: 2 },
		same(returningA),
	],
	[
		'returning, leave-finished of the change that took it out changes nothing',
		returningA,
		{ type: 'leave-finished', change: 2 },
		same(returningA),
	],
	[
		'returning, viewport-detached drops every panel and keeps the change count',
		returningA,
		{ type: 'viewport-detached' },
		{ state: { changes: 3, entering: { kind: 'settled' }, leaving: [] }, commands: [], removed: ['b'] },
	],
];

describe('nextBrnNavigationMenuPanels', () => {
	it('starts unrendered and waits for the first render', () => {
		expect(initialBrnNavigationMenuPanels<Panel>()).toEqual(unrendered);
		expect(startBrnNavigationMenuPanels<Panel>()).toEqual({
			state: unrendered,
			commands: [{ type: 'await-render' }],
			removed: [],
		});
	});

	it.each(table)('%s', (_name, state, event, expected) => {
		expect(nextBrnNavigationMenuPanels(state, event)).toEqual(expected);
	});

	it('has a row for every entering kind and event', () => {
		const pairs = new Set(table.map(([, state, event]) => `${state.entering.kind}×${event.type}`));
		const kinds = ['unrendered', 'mounted-open', 'settled', 'starting', 'returning'];
		const events = [
			'menu-rendered',
			'shown-changed',
			'first-frame-painted',
			'leave-finished',
			'leave-interrupted',
			'viewport-detached',
		];
		expect([...pairs].sort()).toEqual(kinds.flatMap((kind) => events.map((event) => `${kind}×${event}`)).sort());
	});

	it('a leave that finished late does not remove the same panel leaving again', () => {
		const again = nextBrnNavigationMenuPanels(
			nextBrnNavigationMenuPanels(startingB, { type: 'shown-changed', from: 'b', to: 'a' }).state,
			{ type: 'shown-changed', from: 'a', to: 'b' },
		).state;
		expect(nextBrnNavigationMenuPanels(again, { type: 'leave-finished', change: 2 }).state).toBe(again);
	});

	it('gives each panel one phase', () => {
		expect(brnNavigationMenuPanelPhase(mountedA, 'a')).toBe('shown');
		expect(brnNavigationMenuPanelPhase(startingB, 'a')).toBe('ending');
		expect(brnNavigationMenuPanelPhase(startingB, 'b')).toBe('starting');
		expect(brnNavigationMenuPanelPhase(startingB, 'c')).toBe('shown');
		expect(brnNavigationMenuPanelPhase(shownA, 'a')).toBe('shown');
		expect(brnNavigationMenuPanelPhase(returningA, 'a')).toBe('returning');
		expect(brnNavigationMenuPanelPhase(returningA, 'b')).toBe('ending');
		expect(brnNavigationMenuLeavingPanels(returningA)).toEqual(['b']);
	});
});
