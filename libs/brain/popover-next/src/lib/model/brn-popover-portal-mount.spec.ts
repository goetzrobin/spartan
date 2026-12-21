import {
	type BrnPortalMountEvent,
	type BrnPortalMountState,
	type BrnPortalRequest,
	brnPortalMountContainer,
	nextBrnPortalMount,
} from './brn-popover-portal-mount';

type State = BrnPortalMountState<string, string, string, string, string>;
type Event = BrnPortalMountEvent<string, string, string, string, string>;
type Row = State['kind'];
type Column =
	| Event['type']
	| 'mount-started/disconnected'
	| 'container-changed/same'
	| 'container-changed/other-root'
	| 'container-changed/disconnected';

const body = { container: 'body', root: 'document' } as const;
const toBox: BrnPortalRequest<string, string> = {
	requested: { container: 'box', root: 'document', connected: true },
	fallback: body,
};
const toLooseBox: BrnPortalRequest<string, string> = {
	requested: { container: 'box', root: 'box', connected: false },
	fallback: body,
};

const starts: { readonly [Key in Row]: State } = {
	unmounted: { kind: 'unmounted' },
	server: { kind: 'server' },
	mounting: { kind: 'mounting', place: body },
	placed: { kind: 'placed', place: body, keptFrom: null, view: 'view' },
	positioned: {
		kind: 'positioned',
		place: body,
		keptFrom: null,
		view: 'view',
		positioner: 'positioner',
		owner: 'owner',
	},
};

const sent: { readonly [Key in Column]: Event } = {
	'mount-started': { type: 'mount-started', ...toBox },
	'mount-started/disconnected': { type: 'mount-started', ...toLooseBox },
	'view-placed': { type: 'view-placed', view: 'new-view' },
	'view-positioned': { type: 'view-positioned', view: 'new-view', positioner: 'new-positioner', owner: null },
	'embed-failed': { type: 'embed-failed' },
	'container-changed': { type: 'container-changed', ...toBox },
	'container-changed/same': { type: 'container-changed', requested: null, fallback: body },
	'container-changed/other-root': {
		type: 'container-changed',
		requested: { container: 'shadow-box', root: 'shadow', connected: true },
		fallback: body,
	},
	'container-changed/disconnected': { type: 'container-changed', ...toLooseBox },
	'unmount-requested': { type: 'unmount-requested' },
};

const unchanged = (row: string): Record<Column, readonly string[]> => ({
	'mount-started': [row, 'ignored'],
	'mount-started/disconnected': [row, 'ignored'],
	'view-placed': [row, 'ignored'],
	'view-positioned': [row, 'ignored'],
	'embed-failed': [row, 'ignored'],
	'container-changed': [row, 'ignored'],
	'container-changed/same': [row, 'ignored'],
	'container-changed/other-root': [row, 'ignored'],
	'container-changed/disconnected': [row, 'ignored'],
	'unmount-requested': [row, 'ignored'],
});

const table: { readonly [R in Row]: { readonly [C in Column]: readonly string[] } } = {
	unmounted: {
		...unchanged('unmounted'),
		'mount-started': ['mounting in box', 'started'],
		'mount-started/disconnected': ['mounting in body', 'started'],
	},
	server: unchanged('server'),
	mounting: {
		...unchanged('mounting in body'),
		'view-placed': ['placed in body', 'ignored'],
		'view-positioned': ['positioned in body', 'ignored'],
		'embed-failed': ['unmounted', 'ignored'],
		'unmount-requested': ['unmounted', 'ignored'],
	},
	placed: {
		...unchanged('placed in body'),
		'container-changed': ['placed in box', 'ignored', 'move-placed view to box'],
		'container-changed/other-root': ['placed in body kept from shadow-box', 'ignored', 'report-other-root shadow-box'],
		'unmount-requested': ['unmounted', 'ignored', 'destroy-placed view'],
	},
	positioned: {
		...unchanged('positioned in body'),
		'container-changed': ['positioned in box', 'ignored', 'move-positioned positioner to box'],
		'container-changed/other-root': [
			'positioned in body kept from shadow-box',
			'ignored',
			'report-other-root shadow-box',
		],
		'unmount-requested': ['unmounted', 'ignored', 'destroy-positioned view positioner owner'],
	},
};

function described(state: State): string {
	const container = brnPortalMountContainer(state);
	if (container === null) return state.kind;
	const kept = (state.kind === 'placed' || state.kind === 'positioned') && state.keptFrom !== null;
	return kept ? `${state.kind} in ${container} kept from ${state.keptFrom}` : `${state.kind} in ${container}`;
}

function commandOf(
	command: ReturnType<typeof nextBrnPortalMount<string, string, string, string, string>>['commands'][number],
): string {
	switch (command.type) {
		case 'destroy-placed': {
			return `destroy-placed ${command.view}`;
		}
		case 'destroy-positioned': {
			return `destroy-positioned ${command.view} ${command.positioner} ${command.owner ?? 'none'}`;
		}
		case 'move-placed': {
			return `move-placed ${command.view} to ${command.to}`;
		}
		case 'move-positioned': {
			return `move-positioned ${command.positioner} to ${command.to}`;
		}
		case 'report-other-root': {
			return `report-other-root ${command.kept}`;
		}
	}
}

describe('portal mount transition table', () => {
	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it.each(Object.keys(sent) as Column[])('%s gives the listed state, result and commands', (column) => {
			const step = nextBrnPortalMount(starts[row], sent[column]);
			expect([described(step.state), step.result, ...step.commands.map(commandOf)]).toEqual(table[row][column]);
		});
	});

	it('forgets a container it kept the popup from once the container comes back to where the popup is', () => {
		const kept = nextBrnPortalMount(starts.placed, sent['container-changed/other-root']).state;
		const back = nextBrnPortalMount(kept, sent['container-changed/same']).state;
		expect(back).toEqual(starts.placed);
	});
});
