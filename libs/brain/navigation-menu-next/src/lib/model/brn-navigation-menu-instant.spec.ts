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

const same = (state: State): Step => ({ state, commands: [] });

const table: readonly [string, State, Event, Step][] = [
	[
		'closed, opened is animated and listens for window resizes',
		closed,
		{ type: 'opened' },
		{ state: animated, commands: [{ type: 'listen-resize' }] },
	],
	['closed, closed changes nothing', closed, { type: 'closed' }, same(closed)],
	[
		'closed, popup-mounted stays closed, as a kept popup mounts closed',
		closed,
		{ type: 'popup-mounted' },
		same(closed),
	],
	['closed, window-resized changes nothing', closed, { type: 'window-resized' }, same(closed)],
	['closed, mount-settled changes nothing', closed, { type: 'mount-settled', step: 1 }, same(closed)],
	['closed, resize-settled changes nothing', closed, { type: 'resize-settled', step: 1 }, same(closed)],
	['animated, opened changes nothing', animated, { type: 'opened' }, same(animated)],
	[
		'animated, closed is closed and stops listening for window resizes',
		animated,
		{ type: 'closed' },
		{ state: closed, commands: [{ type: 'unlisten-resize' }] },
	],
	[
		'animated, popup-mounted is instant until a 0ms timeout',
		animated,
		{ type: 'popup-mounted' },
		{ state: mounting, commands: [{ type: 'await-mount-settled', step: 2 }] },
	],
	[
		'animated, window-resized is instant until the resize settles',
		animated,
		{ type: 'window-resized' },
		{ state: resizing, commands: [{ type: 'await-resize-settled', step: 2 }] },
	],
	['animated, mount-settled changes nothing', animated, { type: 'mount-settled', step: 1 }, same(animated)],
	['animated, resize-settled changes nothing', animated, { type: 'resize-settled', step: 1 }, same(animated)],
	['mounting, opened changes nothing', mounting, { type: 'opened' }, same(mounting)],
	[
		'mounting, closed is closed and stops listening for window resizes',
		mounting,
		{ type: 'closed' },
		{ state: { kind: 'closed', step: 2 }, commands: [{ type: 'unlisten-resize' }] },
	],
	[
		'mounting, popup-mounted waits for the timeout of the new popup',
		mounting,
		{ type: 'popup-mounted' },
		{ state: { kind: 'mounting', step: 3 }, commands: [{ type: 'await-mount-settled', step: 3 }] },
	],
	[
		'mounting, window-resized is resizing, and the mount timeout no longer ends it',
		mounting,
		{ type: 'window-resized' },
		{ state: { kind: 'resizing', step: 3 }, commands: [{ type: 'await-resize-settled', step: 3 }] },
	],
	[
		'mounting, mount-settled of its step is animated',
		mounting,
		{ type: 'mount-settled', step: 2 },
		same({ kind: 'animated', step: 2 }),
	],
	['mounting, mount-settled of an older step is ignored', mounting, { type: 'mount-settled', step: 1 }, same(mounting)],
	['mounting, resize-settled is ignored', mounting, { type: 'resize-settled', step: 2 }, same(mounting)],
	['resizing, opened changes nothing', resizing, { type: 'opened' }, same(resizing)],
	[
		'resizing, closed is closed and stops listening for window resizes',
		resizing,
		{ type: 'closed' },
		{ state: { kind: 'closed', step: 2 }, commands: [{ type: 'unlisten-resize' }] },
	],
	[
		'resizing, popup-mounted waits for the timeout of the new popup',
		resizing,
		{ type: 'popup-mounted' },
		{ state: { kind: 'mounting', step: 3 }, commands: [{ type: 'await-mount-settled', step: 3 }] },
	],
	[
		'resizing, window-resized again restarts the wait',
		resizing,
		{ type: 'window-resized' },
		{ state: { kind: 'resizing', step: 3 }, commands: [{ type: 'await-resize-settled', step: 3 }] },
	],
	['resizing, mount-settled is ignored', resizing, { type: 'mount-settled', step: 2 }, same(resizing)],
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
		const events = ['opened', 'closed', 'popup-mounted', 'window-resized', 'mount-settled', 'resize-settled'];
		expect([...pairs].sort()).toEqual(kinds.flatMap((kind) => events.map((event) => `${kind}×${event}`)).sort());
	});

	it('is instant while mounting or resizing', () => {
		expect([closed, animated, mounting, resizing].map(brnNavigationMenuIsInstant)).toEqual([false, false, true, true]);
	});
});
