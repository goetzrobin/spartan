import {
	type BrnNavigationMenuPanelsEvent,
	type BrnNavigationMenuPanelsState,
	type BrnNavigationMenuPanelsStep,
	brnNavigationMenuLeavingPanels,
	brnNavigationMenuPanelPhase,
	brnNavigationMenuPanelView,
	initialBrnNavigationMenuPanels,
	nextBrnNavigationMenuPanels,
} from './brn-navigation-menu-panels';

type Panel = 'a' | 'b' | 'c';
type State = BrnNavigationMenuPanelsState<Panel>;
type Event = BrnNavigationMenuPanelsEvent<Panel>;
type Step = BrnNavigationMenuPanelsStep<Panel>;

const outside = { kind: 'outside' } as const;

const still: State = { changes: 0, entering: { kind: 'settled' }, leaving: [], focus: outside };
const shownA: State = { changes: 1, entering: { kind: 'settled' }, leaving: [], focus: outside };
const startingB: State = {
	changes: 2,
	entering: { kind: 'starting', panel: 'b', change: 2 },
	leaving: [{ panel: 'a', change: 2 }],
	focus: outside,
};
const returningA: State = {
	changes: 3,
	entering: { kind: 'returning', panel: 'a', change: 3 },
	leaving: [{ panel: 'b', change: 3 }],
	focus: outside,
};

const table: readonly [string, State, Event, Step][] = [
	[
		'settled, shown-changed from nothing starts the new panel',
		still,
		{ type: 'shown-changed', from: null, to: 'a' },
		{
			state: { changes: 1, entering: { kind: 'starting', panel: 'a', change: 1 }, leaving: [], focus: outside },
			commands: [{ type: 'await-first-frame', change: 1 }],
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
		},
	],
	[
		'settled, shown-changed to nothing keeps the closing panel leaving',
		shownA,
		{ type: 'shown-changed', from: 'a', to: null },
		{
			state: { changes: 2, entering: { kind: 'settled' }, leaving: [{ panel: 'a', change: 2 }], focus: outside },
			commands: [{ type: 'await-leave', panel: 'a', change: 2 }],
		},
	],
	[
		'settled, first-frame-painted changes nothing',
		shownA,
		{ type: 'first-frame-painted', change: 1 },
		{ state: shownA, commands: [] },
	],
	[
		'settled, leave-finished of no leaving panel changes nothing',
		shownA,
		{ type: 'leave-finished', change: 1 },
		{ state: shownA, commands: [] },
	],
	[
		'settled, viewport-detached keeps the change count',
		shownA,
		{ type: 'viewport-detached' },
		{ state: shownA, commands: [] },
	],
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
				focus: outside,
				leaving: [
					{ panel: 'a', change: 2 },
					{ panel: 'b', change: 3 },
				],
			},
			commands: [
				{ type: 'await-first-frame', change: 3 },
				{ type: 'await-leave', panel: 'b', change: 3 },
			],
		},
	],
	[
		'starting, first-frame-painted of its change settles the panel',
		startingB,
		{ type: 'first-frame-painted', change: 2 },
		{ state: { ...startingB, entering: { kind: 'settled' } }, commands: [] },
	],
	[
		'starting, first-frame-painted of an older change is ignored',
		startingB,
		{ type: 'first-frame-painted', change: 1 },
		{ state: startingB, commands: [] },
	],
	[
		'starting, leave-finished removes the panel that left with that change',
		startingB,
		{ type: 'leave-finished', change: 2 },
		{ state: { ...startingB, leaving: [] }, commands: [] },
	],
	[
		'returning, shown-changed to a third panel starts it and keeps both earlier panels leaving',
		returningA,
		{ type: 'shown-changed', from: 'a', to: 'c' },
		{
			state: {
				changes: 4,
				entering: { kind: 'starting', panel: 'c', change: 4 },
				focus: outside,
				leaving: [
					{ panel: 'b', change: 3 },
					{ panel: 'a', change: 4 },
				],
			},
			commands: [
				{ type: 'await-first-frame', change: 4 },
				{ type: 'await-leave', panel: 'a', change: 4 },
			],
		},
	],
	[
		'returning, first-frame-painted of its change settles the panel',
		returningA,
		{ type: 'first-frame-painted', change: 3 },
		{ state: { ...returningA, entering: { kind: 'settled' } }, commands: [] },
	],
	[
		'returning, leave-finished of the change that took it out changes nothing',
		returningA,
		{ type: 'leave-finished', change: 2 },
		{ state: returningA, commands: [] },
	],
	[
		'returning, viewport-detached drops every panel and keeps the change count',
		returningA,
		{ type: 'viewport-detached' },
		{ state: { changes: 3, entering: { kind: 'settled' }, leaving: [], focus: outside }, commands: [] },
	],
	[
		'settled, shown-changed to the panel already shown changes nothing',
		shownA,
		{ type: 'shown-changed', from: 'a', to: 'a' },
		{ state: shownA, commands: [] },
	],
	[
		'starting, viewport-detached drops every panel and keeps the change count',
		startingB,
		{ type: 'viewport-detached' },
		{ state: { changes: 2, entering: { kind: 'settled' }, leaving: [], focus: outside }, commands: [] },
	],
];

describe('nextBrnNavigationMenuPanels', () => {
	it('starts with nothing entering or leaving', () => {
		expect(initialBrnNavigationMenuPanels<Panel>()).toEqual(still);
	});

	it.each(table)('%s', (_name, state, event, expected) => {
		expect(nextBrnNavigationMenuPanels(state, event)).toEqual(expected);
	});

	it('has a row for every entering kind and event', () => {
		const pairs = new Set(table.map(([, state, event]) => `${state.entering.kind}×${event.type}`));
		expect([...pairs].sort()).toEqual(
			[
				'settled×first-frame-painted',
				'settled×leave-finished',
				'settled×shown-changed',
				'settled×viewport-detached',
				'starting×first-frame-painted',
				'starting×leave-finished',
				'starting×shown-changed',
				'starting×viewport-detached',
				'returning×first-frame-painted',
				'returning×leave-finished',
				'returning×shown-changed',
				'returning×viewport-detached',
			].sort(),
		);
	});

	it('a leave that finished late does not remove the same panel leaving again', () => {
		const again = nextBrnNavigationMenuPanels(
			nextBrnNavigationMenuPanels(startingB, { type: 'shown-changed', from: 'b', to: 'a' }).state,
			{ type: 'shown-changed', from: 'a', to: 'b' },
		).state;
		expect(nextBrnNavigationMenuPanels(again, { type: 'leave-finished', change: 2 }).state).toBe(again);
	});

	it('gives each panel one phase', () => {
		expect(brnNavigationMenuPanelPhase(startingB, 'a')).toBe('ending');
		expect(brnNavigationMenuPanelPhase(startingB, 'b')).toBe('starting');
		expect(brnNavigationMenuPanelPhase(startingB, 'c')).toBe('shown');
		expect(brnNavigationMenuPanelPhase(shownA, 'a')).toBe('shown');
		expect(brnNavigationMenuPanelPhase(returningA, 'a')).toBe('returning');
		expect(brnNavigationMenuPanelPhase(returningA, 'b')).toBe('ending');
		expect(brnNavigationMenuLeavingPanels(returningA)).toEqual(['b']);
	});

	describe('focus', () => {
		const insideA: State = { ...startingB, focus: { kind: 'inside', panel: 'a' } };
		const focusTable: readonly [string, State, Event, State][] = [
			['outside, focus-entered moves inside that panel', startingB, { type: 'focus-entered', panel: 'a' }, insideA],
			['outside, focus-left changes nothing', startingB, { type: 'focus-left', panel: 'a' }, startingB],
			[
				'inside, focus-entered of another panel moves inside it',
				insideA,
				{ type: 'focus-entered', panel: 'b' },
				{ ...startingB, focus: { kind: 'inside', panel: 'b' } },
			],
			['inside, focus-left of that panel is outside', insideA, { type: 'focus-left', panel: 'a' }, startingB],
			['inside, focus-left of another panel changes nothing', insideA, { type: 'focus-left', panel: 'b' }, insideA],
			[
				'inside, viewport-detached is outside',
				insideA,
				{ type: 'viewport-detached' },
				{ changes: 2, entering: { kind: 'settled' }, leaving: [], focus: outside },
			],
		];

		it.each(focusTable)('%s', (_name, state, event, expected) => {
			expect(nextBrnNavigationMenuPanels(state, event)).toEqual({ state: expected, commands: [] });
		});

		it('keeps a leaving panel out of the flow, and inert unless focus is inside it', () => {
			expect(brnNavigationMenuPanelView(startingB, 'a')).toEqual({
				startingStyle: false,
				endingStyle: true,
				outOfFlow: true,
				inert: true,
			});
			expect(brnNavigationMenuPanelView(insideA, 'a')).toEqual({
				startingStyle: false,
				endingStyle: true,
				outOfFlow: true,
				inert: false,
			});
			expect(brnNavigationMenuPanelView(startingB, 'b')).toEqual({
				startingStyle: true,
				endingStyle: false,
				outOfFlow: false,
				inert: false,
			});
			expect(brnNavigationMenuPanelView(returningA, 'a')).toEqual({
				startingStyle: false,
				endingStyle: true,
				outOfFlow: false,
				inert: false,
			});
		});
	});
});
