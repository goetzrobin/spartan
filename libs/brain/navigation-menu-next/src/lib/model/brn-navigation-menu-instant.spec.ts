import {
	type BrnNavigationMenuInstantEvent,
	type BrnNavigationMenuInstantState,
	type BrnNavigationMenuInstantStep,
	brnNavigationMenuIsInstant,
	initialBrnNavigationMenuInstant,
	nextBrnNavigationMenuInstant,
} from './brn-navigation-menu-instant';

type State = BrnNavigationMenuInstantState;
type Event = BrnNavigationMenuInstantEvent;
type Step = BrnNavigationMenuInstantStep;

const closed: State = { kind: 'closed', step: 1 };
const animated: State = { kind: 'animated', step: 1 };
const mounting: State = { kind: 'mounting', step: 2 };
const resizing: State = { kind: 'resizing', step: 2 };
const panel = { name: 'products' };

const same = (state: State): Step => ({ state, commands: [] });

const table: readonly [string, State, Event, Step][] = [
	['closed, shown-changed to a panel is animated', closed, { type: 'shown-changed', to: panel }, same(animated)],
	['closed, shown-changed to nothing stays closed', closed, { type: 'shown-changed', to: null }, same(closed)],
	[
		'closed, popup-mounted stays closed, as a kept popup mounts closed',
		closed,
		{ type: 'popup-mounted' },
		same(closed),
	],
	['closed, window-resized changes nothing', closed, { type: 'window-resized' }, same(closed)],
	['closed, frame-painted changes nothing', closed, { type: 'frame-painted', step: 1 }, same(closed)],
	['closed, resize-settled changes nothing', closed, { type: 'resize-settled', step: 1 }, same(closed)],
	[
		'animated, shown-changed to another panel changes nothing',
		animated,
		{ type: 'shown-changed', to: panel },
		same(animated),
	],
	['animated, shown-changed to nothing is closed', animated, { type: 'shown-changed', to: null }, same(closed)],
	[
		'animated, popup-mounted is instant until its first frame is painted',
		animated,
		{ type: 'popup-mounted' },
		{ state: mounting, commands: [{ type: 'await-frame', step: 2 }] },
	],
	[
		'animated, window-resized is instant until the resize settles',
		animated,
		{ type: 'window-resized' },
		{ state: resizing, commands: [{ type: 'await-resize-settled', step: 2 }] },
	],
	['animated, frame-painted changes nothing', animated, { type: 'frame-painted', step: 1 }, same(animated)],
	['animated, resize-settled changes nothing', animated, { type: 'resize-settled', step: 1 }, same(animated)],
	[
		'mounting, shown-changed to another panel changes nothing',
		mounting,
		{ type: 'shown-changed', to: panel },
		same(mounting),
	],
	[
		'mounting, shown-changed to nothing is closed',
		mounting,
		{ type: 'shown-changed', to: null },
		same({ kind: 'closed', step: 2 }),
	],
	[
		'mounting, popup-mounted waits for the frame of the new popup',
		mounting,
		{ type: 'popup-mounted' },
		{ state: { kind: 'mounting', step: 3 }, commands: [{ type: 'await-frame', step: 3 }] },
	],
	[
		'mounting, window-resized is resizing, and the first frame no longer ends it',
		mounting,
		{ type: 'window-resized' },
		{ state: { kind: 'resizing', step: 3 }, commands: [{ type: 'await-resize-settled', step: 3 }] },
	],
	[
		'mounting, frame-painted of its step is animated',
		mounting,
		{ type: 'frame-painted', step: 2 },
		same({ kind: 'animated', step: 2 }),
	],
	['mounting, frame-painted of an older step is ignored', mounting, { type: 'frame-painted', step: 1 }, same(mounting)],
	['mounting, resize-settled is ignored', mounting, { type: 'resize-settled', step: 2 }, same(mounting)],
	[
		'resizing, shown-changed to another panel changes nothing',
		resizing,
		{ type: 'shown-changed', to: panel },
		same(resizing),
	],
	[
		'resizing, shown-changed to nothing is closed',
		resizing,
		{ type: 'shown-changed', to: null },
		same({ kind: 'closed', step: 2 }),
	],
	[
		'resizing, popup-mounted waits for the frame of the new popup',
		resizing,
		{ type: 'popup-mounted' },
		{ state: { kind: 'mounting', step: 3 }, commands: [{ type: 'await-frame', step: 3 }] },
	],
	[
		'resizing, window-resized again restarts the wait',
		resizing,
		{ type: 'window-resized' },
		{ state: { kind: 'resizing', step: 3 }, commands: [{ type: 'await-resize-settled', step: 3 }] },
	],
	['resizing, frame-painted is ignored', resizing, { type: 'frame-painted', step: 2 }, same(resizing)],
	[
		'resizing, resize-settled of its step is animated',
		resizing,
		{ type: 'resize-settled', step: 2 },
		same({ kind: 'animated', step: 2 }),
	],
	[
		'resizing, resize-settled of an earlier resize is ignored',
		resizing,
		{ type: 'resize-settled', step: 1 },
		same(resizing),
	],
];

describe('nextBrnNavigationMenuInstant', () => {
	it('starts closed', () => {
		expect(initialBrnNavigationMenuInstant()).toEqual({ kind: 'closed', step: 0 });
	});

	it.each(table)('%s', (_name, state, event, expected) => {
		expect(nextBrnNavigationMenuInstant(state, event)).toEqual(expected);
	});

	it('has a row for every state and event', () => {
		const pairs = new Set(table.map(([, state, event]) => `${state.kind}×${event.type}`));
		const kinds = ['closed', 'animated', 'mounting', 'resizing'];
		const events = ['shown-changed', 'popup-mounted', 'window-resized', 'frame-painted', 'resize-settled'];
		expect([...pairs].sort()).toEqual(kinds.flatMap((kind) => events.map((event) => `${kind}×${event}`)).sort());
	});

	it('is instant while mounting or resizing', () => {
		expect([closed, animated, mounting, resizing].map(brnNavigationMenuIsInstant)).toEqual([false, false, true, true]);
	});
});
