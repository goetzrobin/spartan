import {
	type BrnNavigationMenuEvent,
	type BrnNavigationMenuState,
	type BrnNavigationMenuStep,
	brnNavigationMenuPanelView,
	nextBrnNavigationMenu,
	startBrnNavigationMenu,
} from './brn-navigation-menu-state';

type Panel = 'a' | 'b';
type State = BrnNavigationMenuState<Panel>;
type Event = BrnNavigationMenuEvent<Panel>;
type Step = BrnNavigationMenuStep<Panel>;

const uncontrolled = { controlled: false };
const outside = { kind: 'outside' } as const;
const start = startBrnNavigationMenu<Panel>().state;
const openA: State = {
	...start,
	size: { kind: 'measured', width: 200, height: 100 },
	panels: { changes: 1, entering: { kind: 'settled' }, leaving: [], focus: outside },
	instant: { kind: 'animated', step: 0 },
};
const leavingA: State = {
	...openA,
	panels: {
		changes: 2,
		entering: { kind: 'starting', panel: 'b', change: 2 },
		leaving: [{ panel: 'a', change: 2 }],
		focus: { kind: 'inside', panel: 'a' },
	},
};

const table: readonly [string, State, Event, Step][] = [
	[
		'items-ready goes to the value model',
		start,
		{ type: 'items-ready', value: null, defaultValue: 'a' },
		{ state: { ...start, value: { kind: 'requested', value: 'a' } }, commands: [{ type: 'show', value: 'a' }] },
	],
	[
		'value-input goes to the value model',
		start,
		{ type: 'value-input', value: 'b' },
		{ state: { ...start, value: { kind: 'requested', value: 'b' } }, commands: [{ type: 'show', value: 'b' }] },
	],
	[
		'shown goes to the value model',
		start,
		{ type: 'shown', value: 'a' },
		{ state: { ...start, value: { kind: 'reported', value: 'a' } }, commands: [{ type: 'emit-value', value: 'a' }] },
	],
	[
		'show-settled goes to the value model',
		start,
		{ type: 'show-settled', value: 'a', shown: 'a' },
		{ state: start, commands: [] },
	],
	[
		'show-unmatched goes to the value model',
		start,
		{ type: 'show-unmatched', value: 'a', shown: null },
		{ state: start, commands: [] },
	],
	[
		'viewport-measured goes to the size model',
		start,
		{ type: 'viewport-measured', width: 200, height: 100 },
		{ state: { ...start, size: { kind: 'measured', width: 200, height: 100 } }, commands: [] },
	],
	[
		'viewport-detached forgets the size and drops the panels',
		leavingA,
		{ type: 'viewport-detached' },
		{
			state: {
				...leavingA,
				size: { kind: 'unmeasured' },
				panels: { changes: 2, entering: { kind: 'settled' }, leaving: [], focus: outside },
			},
			commands: [],
		},
	],
	[
		'shown-changed goes to the instant model and then the panels model',
		start,
		{ type: 'shown-changed', from: null, to: 'a' },
		{
			state: {
				...start,
				panels: { changes: 1, entering: { kind: 'starting', panel: 'a', change: 1 }, leaving: [], focus: outside },
				instant: { kind: 'animated', step: 0 },
			},
			commands: [{ type: 'await-first-frame', change: 1 }],
		},
	],
	[
		'first-frame-painted goes to the panels model',
		leavingA,
		{ type: 'first-frame-painted', change: 2 },
		{ state: { ...leavingA, panels: { ...leavingA.panels, entering: { kind: 'settled' } } }, commands: [] },
	],
	[
		'leave-finished goes to the panels model',
		leavingA,
		{ type: 'leave-finished', change: 2 },
		{ state: { ...leavingA, panels: { ...leavingA.panels, leaving: [] } }, commands: [] },
	],
	[
		'focus-entered goes to the panels model',
		openA,
		{ type: 'focus-entered', panel: 'a' },
		{ state: { ...openA, panels: { ...openA.panels, focus: { kind: 'inside', panel: 'a' } } }, commands: [] },
	],
	[
		'focus-left goes to the panels model',
		leavingA,
		{ type: 'focus-left', panel: 'a' },
		{ state: { ...leavingA, panels: { ...leavingA.panels, focus: outside } }, commands: [] },
	],
	[
		'popup-mounted goes to the instant model',
		openA,
		{ type: 'popup-mounted' },
		{ state: { ...openA, instant: { kind: 'mounting', step: 1 } }, commands: [{ type: 'await-frame', step: 1 }] },
	],
	[
		'window-resized goes to the instant model',
		openA,
		{ type: 'window-resized' },
		{
			state: { ...openA, instant: { kind: 'resizing', step: 1 } },
			commands: [{ type: 'await-resize-settled', step: 1 }],
		},
	],
	[
		'frame-painted goes to the instant model',
		{ ...openA, instant: { kind: 'mounting', step: 1 } },
		{ type: 'frame-painted', step: 1 },
		{ state: { ...openA, instant: { kind: 'animated', step: 1 } }, commands: [] },
	],
	[
		'resize-settled goes to the instant model',
		{ ...openA, instant: { kind: 'resizing', step: 1 } },
		{ type: 'resize-settled', step: 1 },
		{ state: { ...openA, instant: { kind: 'animated', step: 1 } }, commands: [] },
	],
];

describe('nextBrnNavigationMenu', () => {
	it('starts with every sub-model at its start', () => {
		expect(startBrnNavigationMenu<Panel>()).toEqual({
			state: {
				value: { kind: 'reported', value: null },
				size: { kind: 'unmeasured' },
				panels: { changes: 0, entering: { kind: 'settled' }, leaving: [], focus: outside },
				instant: { kind: 'closed', step: 0 },
			},
			commands: [],
		});
	});

	it.each(table)('%s', (_name, state, event, expected) => {
		expect(nextBrnNavigationMenu(state, event, uncontrolled)).toEqual(expected);
	});

	it('has a row for every event', () => {
		expect([...new Set(table.map(([, , event]) => event.type))].sort()).toEqual(
			[
				'items-ready',
				'value-input',
				'shown',
				'show-settled',
				'show-unmatched',
				'viewport-measured',
				'viewport-detached',
				'shown-changed',
				'first-frame-painted',
				'leave-finished',
				'focus-entered',
				'focus-left',
				'popup-mounted',
				'window-resized',
				'frame-painted',
				'resize-settled',
			].sort(),
		);
	});

	it('reads the panel view from the panels model', () => {
		expect(brnNavigationMenuPanelView(leavingA, 'a')).toEqual({
			startingStyle: false,
			endingStyle: true,
			outOfFlow: true,
			inert: false,
		});
	});
});
