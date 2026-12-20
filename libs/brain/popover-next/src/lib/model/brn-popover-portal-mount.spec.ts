import {
	type BrnPortalMountEvent,
	type BrnPortalMountState,
	brnPortalMountContainer,
	nextBrnPortalMount,
} from './brn-popover-portal-mount';

type State = BrnPortalMountState<string, string, string, string>;
type Event = BrnPortalMountEvent<string, string, string, string>;
type Row = State['kind'];
type Column = Event['type'];

const starts: { readonly [Key in Row]: State } = {
	unmounted: { kind: 'unmounted' },
	server: { kind: 'server' },
	mounting: { kind: 'mounting', container: 'body' },
	placed: { kind: 'placed', container: 'body', view: 'view' },
	positioned: { kind: 'positioned', container: 'body', view: 'view', positioner: 'positioner', owner: 'owner' },
};

const sent: { readonly [Key in Column]: Event } = {
	'mount-started': { type: 'mount-started', container: 'box' },
	'view-placed': { type: 'view-placed', view: 'new-view' },
	'view-positioned': { type: 'view-positioned', view: 'new-view', positioner: 'new-positioner', owner: null },
	'embed-failed': { type: 'embed-failed' },
	'unmount-requested': { type: 'unmount-requested' },
};

const table: { readonly [R in Row]: { readonly [C in Column]: readonly string[] } } = {
	unmounted: {
		'mount-started': ['mounting in box', 'started'],
		'view-placed': ['unmounted', 'ignored'],
		'view-positioned': ['unmounted', 'ignored'],
		'embed-failed': ['unmounted', 'ignored'],
		'unmount-requested': ['unmounted', 'ignored'],
	},
	server: {
		'mount-started': ['server', 'ignored'],
		'view-placed': ['server', 'ignored'],
		'view-positioned': ['server', 'ignored'],
		'embed-failed': ['server', 'ignored'],
		'unmount-requested': ['server', 'ignored'],
	},
	mounting: {
		'mount-started': ['mounting in body', 'ignored'],
		'view-placed': ['placed in body', 'ignored'],
		'view-positioned': ['positioned in body', 'ignored'],
		'embed-failed': ['unmounted', 'ignored'],
		'unmount-requested': ['unmounted', 'ignored'],
	},
	placed: {
		'mount-started': ['placed in body', 'ignored'],
		'view-placed': ['placed in body', 'ignored'],
		'view-positioned': ['placed in body', 'ignored'],
		'embed-failed': ['placed in body', 'ignored'],
		'unmount-requested': ['unmounted', 'ignored', 'destroy-placed view'],
	},
	positioned: {
		'mount-started': ['positioned in body', 'ignored'],
		'view-placed': ['positioned in body', 'ignored'],
		'view-positioned': ['positioned in body', 'ignored'],
		'embed-failed': ['positioned in body', 'ignored'],
		'unmount-requested': ['unmounted', 'ignored', 'destroy-positioned view positioner owner'],
	},
};

function described(state: State): string {
	const container = brnPortalMountContainer(state);
	return container === null ? state.kind : `${state.kind} in ${container}`;
}

describe('portal mount transition table', () => {
	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it.each(Object.keys(sent) as Column[])('%s gives the listed state, result and commands', (column) => {
			const step = nextBrnPortalMount(starts[row], sent[column]);
			const commands = step.commands.map((command) =>
				command.type === 'destroy-placed'
					? `destroy-placed ${command.view}`
					: `destroy-positioned ${command.view} ${command.positioner} ${command.owner ?? 'none'}`,
			);
			expect([described(step.state), step.result, ...commands]).toEqual(table[row][column]);
		});
	});

	it('keeps the view it placed, and the positioner and owner it positioned', () => {
		const placed = nextBrnPortalMount(starts.mounting, sent['view-placed']).state;
		expect(placed).toEqual({ kind: 'placed', container: 'body', view: 'new-view' });
		const positioned = nextBrnPortalMount(starts.mounting, sent['view-positioned']).state;
		expect(positioned).toEqual({
			kind: 'positioned',
			container: 'body',
			view: 'new-view',
			positioner: 'new-positioner',
			owner: null,
		});
	});
});
