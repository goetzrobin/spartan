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
		'closed, popup-mounted closed stays closed, as a kept popup mounts closed',
		closed,
		{ type: 'popup-mounted', open: false },
		same(closed),
	],
	[
		'closed, popup-mounted open before opened listens and is instant until a 0ms timeout',
		closed,
		{ type: 'popup-mounted', open: true },
		{
			state: { kind: 'mounting', step: 2 },
			commands: [{ type: 'listen-resize' }, { type: 'await-mount-settled', step: 2 }],
		},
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
		'animated, popup-mounted open is instant until a 0ms timeout',
		animated,
		{ type: 'popup-mounted', open: true },
		{ state: mounting, commands: [{ type: 'await-mount-settled', step: 2 }] },
	],
	['animated, popup-mounted closed changes nothing', animated, { type: 'popup-mounted', open: false }, same(animated)],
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
		{ type: 'popup-mounted', open: true },
		{ state: { kind: 'mounting', step: 3 }, commands: [{ type: 'await-mount-settled', step: 3 }] },
	],
	['mounting, popup-mounted closed changes nothing', mounting, { type: 'popup-mounted', open: false }, same(mounting)],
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
		{ type: 'popup-mounted', open: true },
		{ state: { kind: 'mounting', step: 3 }, commands: [{ type: 'await-mount-settled', step: 3 }] },
	],
	['resizing, popup-mounted closed changes nothing', resizing, { type: 'popup-mounted', open: false }, same(resizing)],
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
		const name = (event: Event) => (event.type === 'popup-mounted' ? `popup-mounted-${event.open}` : event.type);
		const pairs = new Set(table.map(([, state, event]) => `${state.kind}×${name(event)}`));
		const kinds = ['closed', 'animated', 'mounting', 'resizing'];
		const events = [
			'opened',
			'closed',
			'popup-mounted-true',
			'popup-mounted-false',
			'window-resized',
			'mount-settled',
			'resize-settled',
		];
		expect([...pairs].sort()).toEqual(kinds.flatMap((kind) => events.map((event) => `${kind}×${event}`)).sort());
	});

	it.each([
		['opened first', [{ type: 'opened' }, { type: 'popup-mounted', open: true }]],
		['popup-mounted first', [{ type: 'popup-mounted', open: true }, { type: 'opened' }]],
	] as const)('opening with the popup mounting reads the same whichever comes first: %s', (_name, events) => {
		const end = events.reduce<Step>(
			(step, event) => {
				const next = nextBrnNavigationMenuInstant(step.state, event);
				return { state: next.state, commands: [...step.commands, ...next.commands] };
			},
			{ state: initialBrnNavigationMenuInstant(), commands: [] },
		);
		expect(end.state).toEqual({ kind: 'mounting', step: 1 });
		expect([...end.commands].sort((a, b) => a.type.localeCompare(b.type))).toEqual([
			{ type: 'await-mount-settled', step: 1 },
			{ type: 'listen-resize' },
		]);
	});

	it('is instant while mounting or resizing', () => {
		expect([closed, animated, mounting, resizing].map(brnNavigationMenuIsInstant)).toEqual([false, false, true, true]);
	});
});
