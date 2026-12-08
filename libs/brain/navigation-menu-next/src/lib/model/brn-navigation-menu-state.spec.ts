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
const start = startBrnNavigationMenu<Panel>().state;
const rendered: State = { ...start, panels: { ...start.panels, entering: { kind: 'settled' } } };
const openA: State = {
	...rendered,
	size: { kind: 'measured', width: 200, height: 100 },
	shown: 'a',
	panels: { changes: 1, entering: { kind: 'settled' }, leaving: [] },
	instant: { kind: 'animated', step: 0 },
};
const leavingA: State = {
	...openA,
	shown: 'b',
	panels: { changes: 2, entering: { kind: 'starting', panel: 'b', change: 2 }, leaving: [{ panel: 'a', change: 2 }] },
	focus: { kind: 'inside', panel: 'a' },
};

type PanelView = ReturnType<typeof brnNavigationMenuPanelView>;

const still: PanelView = { startingStyle: false, endingStyle: false, outOfFlow: false, inert: false };
const closingA: State = {
	...openA,
	shown: null,
	panels: { changes: 2, entering: { kind: 'settled' }, leaving: [{ panel: 'a', change: 2 }] },
	instant: { kind: 'closed', step: 0 },
};
const closedAfterLeave: State = { ...closingA, panels: { ...closingA.panels, leaving: [] } };

const panelViews: readonly [string, State, Panel, Panel | null, PanelView][] = [
	[
		'a leaving panel with focus outside is out of the flow and inert',
		{ ...leavingA, focus: { kind: 'outside' } },
		'a',
		'b',
		{ startingStyle: false, endingStyle: true, outOfFlow: true, inert: true },
	],
	[
		'a leaving panel with focus inside is out of the flow and not inert',
		leavingA,
		'a',
		'b',
		{ startingStyle: false, endingStyle: true, outOfFlow: true, inert: false },
	],
	['the entering panel starts', leavingA, 'b', 'b', { ...still, startingStyle: true }],
	[
		'a returning panel ends until it is painted again',
		{ ...openA, panels: { changes: 3, entering: { kind: 'returning', panel: 'a', change: 3 }, leaving: [] } },
		'a',
		'a',
		{ ...still, endingStyle: true },
	],
	[
		'a panel the open popover renders before the menu hears it is shown starts [navsrc-1]',
		rendered,
		'a',
		'a',
		{ ...still, startingStyle: true },
	],
	[
		'a panel the open popover switched to before the menu hears it starts [navsrc-1]',
		{ ...openA, shown: 'b' },
		'a',
		'a',
		{ ...still, startingStyle: true },
	],
	['the shown panel of an open popover is still', openA, 'a', 'a', still],
	['a panel no open popover renders is still', rendered, 'a', null, still],
	[
		'a closing panel that has not finished its leave ends, out of the flow',
		closingA,
		'a',
		null,
		{ startingStyle: false, endingStyle: true, outOfFlow: true, inert: true },
	],
	[
		'a closing panel whose leave ended before the popup closed does not start again',
		closedAfterLeave,
		'a',
		null,
		still,
	],
];

const table: readonly [string, State, Event, Step][] = [
	[
		'items-ready goes to the value model',
		rendered,
		{ type: 'items-ready', value: null, defaultValue: 'a' },
		{ state: { ...rendered, value: { kind: 'requested', value: 'a' } }, commands: [{ type: 'show', value: 'a' }] },
	],
	[
		'value-input goes to the value model',
		rendered,
		{ type: 'value-input', value: 'b' },
		{ state: { ...rendered, value: { kind: 'requested', value: 'b' } }, commands: [{ type: 'show', value: 'b' }] },
	],
	[
		'shown goes to the value model',
		rendered,
		{ type: 'shown', value: 'a' },
		{ state: { ...rendered, value: { kind: 'reported', value: 'a' } }, commands: [{ type: 'emit-value', value: 'a' }] },
	],
	[
		'show-settled goes to the value model',
		rendered,
		{ type: 'show-settled', value: 'a', shown: 'a' },
		{ state: rendered, commands: [] },
	],
	[
		'show-unmatched goes to the value model',
		rendered,
		{ type: 'show-unmatched', value: 'a', shown: null },
		{ state: rendered, commands: [] },
	],
	[
		'viewport-measured goes to the size model',
		rendered,
		{ type: 'viewport-measured', width: 200, height: 100 },
		{ state: { ...rendered, size: { kind: 'measured', width: 200, height: 100 } }, commands: [] },
	],
	[
		'viewport-detached forgets the size, drops the panels and moves focus out of a removed panel',
		leavingA,
		{ type: 'viewport-detached' },
		{
			state: {
				...leavingA,
				size: { kind: 'unmeasured' },
				panels: { changes: 2, entering: { kind: 'settled' }, leaving: [] },
				focus: { kind: 'outside' },
			},
			commands: [],
		},
	],
	['menu-rendered goes to the panels model', start, { type: 'menu-rendered' }, { state: rendered, commands: [] }],
	[
		'shown-changed from nothing opens the instant model and starts the panel',
		rendered,
		{ type: 'shown-changed', to: 'a' },
		{
			state: {
				...rendered,
				shown: 'a',
				panels: { changes: 1, entering: { kind: 'starting', panel: 'a', change: 1 }, leaving: [] },
				instant: { kind: 'animated', step: 0 },
			},
			commands: [{ type: 'listen-resize' }, { type: 'await-first-frame', change: 1 }],
		},
	],
	[
		'shown-changed between panels leaves the instant model alone',
		openA,
		{ type: 'shown-changed', to: 'b' },
		{
			state: {
				...openA,
				shown: 'b',
				panels: {
					changes: 2,
					entering: { kind: 'starting', panel: 'b', change: 2 },
					leaving: [{ panel: 'a', change: 2 }],
				},
			},
			commands: [
				{ type: 'await-first-frame', change: 2 },
				{ type: 'await-leave', panel: 'a', change: 2 },
			],
		},
	],
	[
		'shown-changed to nothing closes the instant model and keeps the panel leaving',
		openA,
		{ type: 'shown-changed', to: null },
		{
			state: {
				...openA,
				shown: null,
				panels: { changes: 2, entering: { kind: 'settled' }, leaving: [{ panel: 'a', change: 2 }] },
				instant: { kind: 'closed', step: 0 },
			},
			commands: [{ type: 'unlisten-resize' }, { type: 'await-leave', panel: 'a', change: 2 }],
		},
	],
	[
		'shown-changed to the panel already shown, as closed after closing, changes nothing',
		{ ...openA, shown: null, instant: { kind: 'closed', step: 0 } },
		{ type: 'shown-changed', to: null },
		{ state: { ...openA, shown: null, instant: { kind: 'closed', step: 0 } }, commands: [] },
	],
	[
		'first-frame-painted goes to the panels model',
		leavingA,
		{ type: 'first-frame-painted', change: 2 },
		{ state: { ...leavingA, panels: { ...leavingA.panels, entering: { kind: 'settled' } } }, commands: [] },
	],
	[
		'leave-finished removes the panel and moves focus out of it',
		leavingA,
		{ type: 'leave-finished', change: 2 },
		{ state: { ...leavingA, panels: { ...leavingA.panels, leaving: [] }, focus: { kind: 'outside' } }, commands: [] },
	],
	[
		'leave-finished after a close removes the panel, while the popup may still be closing',
		closingA,
		{ type: 'leave-finished', change: 2 },
		{ state: closedAfterLeave, commands: [] },
	],
	[
		'leave-interrupted goes to the panels model',
		leavingA,
		{ type: 'leave-interrupted', change: 2 },
		{ state: leavingA, commands: [{ type: 'await-leave-animations', panel: 'a', change: 2 }] },
	],
	[
		'focus-entered goes to the focus model',
		openA,
		{ type: 'focus-entered', panel: 'a' },
		{ state: { ...openA, focus: { kind: 'inside', panel: 'a' } }, commands: [] },
	],
	[
		'focus-left goes to the focus model',
		leavingA,
		{ type: 'focus-left', panel: 'a' },
		{ state: { ...leavingA, focus: { kind: 'outside' } }, commands: [] },
	],
	[
		'popup-mounted goes to the instant model',
		openA,
		{ type: 'popup-mounted', open: true },
		{
			state: { ...openA, instant: { kind: 'mounting', step: 1 } },
			commands: [{ type: 'await-mount-settled', step: 1 }],
		},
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
		'mount-settled goes to the instant model',
		{ ...openA, instant: { kind: 'mounting', step: 1 } },
		{ type: 'mount-settled', step: 1 },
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
	it('starts with every sub-model at its start and waits for the first render', () => {
		expect(startBrnNavigationMenu<Panel>()).toEqual({
			state: {
				value: { kind: 'reported', value: null },
				shown: null,
				size: { kind: 'unmeasured' },
				panels: { changes: 0, entering: { kind: 'unrendered' }, leaving: [] },
				focus: { kind: 'outside' },
				instant: { kind: 'closed', step: 0 },
			},
			commands: [{ type: 'await-render' }],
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
				'menu-rendered',
				'shown-changed',
				'first-frame-painted',
				'leave-finished',
				'leave-interrupted',
				'focus-entered',
				'focus-left',
				'popup-mounted',
				'window-resized',
				'mount-settled',
				'resize-settled',
			].sort(),
		);
	});

	it.each(panelViews)('panel view: %s', (_, state, panel, active, view) => {
		expect(brnNavigationMenuPanelView(state, panel, active)).toEqual(view);
	});
});
