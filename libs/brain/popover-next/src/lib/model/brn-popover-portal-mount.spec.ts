import {
	type BrnPortalMountEvent,
	type BrnPortalMountState,
	type BrnPortalRequest,
	brnPortalMountContainer,
	brnPortalMountMoves,
	brnPortalMountStarts,
	nextBrnPortalMount,
} from './brn-popover-portal-mount';

type State = BrnPortalMountState<string, string, string, string, string>;
type Event = BrnPortalMountEvent<string, string, string, string, string>;
type Row = State['kind'];
type Column =
	| Event['type']
	| 'mount-started/disconnected'
	| 'mount-started/inherit'
	| 'mount-started/body'
	| 'container-changed/same'
	| 'container-changed/other-root'
	| 'container-changed/disconnected';

const body = { container: 'body', root: 'document' } as const;
const parent = { container: 'parent', root: 'document' } as const;
const toBox: BrnPortalRequest<string, string> = {
	requested: { kind: 'element', container: 'box', root: 'document', connected: true },
	fallback: body,
	body,
};
const toLooseBox: BrnPortalRequest<string, string> = {
	requested: { kind: 'element', container: 'box', root: 'box', connected: false },
	fallback: body,
	body,
};

const starts: { readonly [Key in Row]: State } = {
	unmounted: { kind: 'unmounted' },
	server: { kind: 'server' },
	mounting: { kind: 'mounting', place: body },
	placed: { kind: 'placed', place: body, view: 'view' },
	positioned: {
		kind: 'positioned',
		place: body,
		view: 'view',
		positioner: 'positioner',
		owner: 'owner',
	},
};

const sent: { readonly [Key in Column]: Event } = {
	'mount-started': { type: 'mount-started', ...toBox },
	'mount-started/disconnected': { type: 'mount-started', ...toLooseBox },
	'mount-started/inherit': { type: 'mount-started', requested: { kind: 'inherit' }, fallback: parent, body },
	'mount-started/body': { type: 'mount-started', requested: { kind: 'body' }, fallback: parent, body },
	'view-placed': { type: 'view-placed', view: 'new-view' },
	'view-positioned': { type: 'view-positioned', view: 'new-view', positioner: 'new-positioner', owner: null },
	'embed-failed': { type: 'embed-failed' },
	'container-changed': { type: 'container-changed', ...toBox },
	'container-changed/same': { type: 'container-changed', requested: { kind: 'inherit' }, fallback: body, body },
	'container-changed/other-root': {
		type: 'container-changed',
		requested: { kind: 'element', container: 'shadow-box', root: 'shadow', connected: true },
		fallback: body,
		body,
	},
	'container-changed/disconnected': { type: 'container-changed', ...toLooseBox },
	'unmount-requested': { type: 'unmount-requested' },
};

const unchanged = (row: string): Record<Column, readonly string[]> => ({
	'mount-started': [row, 'ignored'],
	'mount-started/disconnected': [row, 'ignored'],
	'mount-started/inherit': [row, 'ignored'],
	'mount-started/body': [row, 'ignored'],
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
		'mount-started/inherit': ['mounting in parent', 'started'],
		'mount-started/body': ['mounting in body', 'started'],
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
		'container-changed': ['placed in box', 'moved', 'move-placed view to box'],
		'container-changed/other-root': ['placed in body', 'kept'],
		'unmount-requested': ['unmounted', 'ignored', 'destroy-placed view'],
	},
	positioned: {
		...unchanged('positioned in body'),
		'container-changed': ['positioned in box', 'moved', 'move-positioned positioner to box'],
		'container-changed/other-root': ['positioned in body', 'kept'],
		'unmount-requested': ['unmounted', 'ignored', 'destroy-positioned view positioner owner'],
	},
};

function described(state: State): string {
	const container = brnPortalMountContainer(state);
	return container === null ? state.kind : `${state.kind} in ${container}`;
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
	}
}

describe('portal mount transition table', () => {
	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it.each(Object.keys(sent) as Column[])('%s gives the listed state, result and commands', (column) => {
			const step = nextBrnPortalMount(starts[row], sent[column]);
			expect([described(step.state), step.result, ...step.commands.map(commandOf)]).toEqual(table[row][column]);
		});
	});

	it('starts a mount only while unmounted, so the server state reads no DOM for a request', () => {
		const starting = (Object.keys(starts) as Row[]).filter((row) => brnPortalMountStarts(starts[row]));
		expect(starting).toEqual(['unmounted']);
	});

	it('acts on a container change only once the popup is placed or positioned', () => {
		const moving = (Object.keys(starts) as Row[]).filter((row) => brnPortalMountMoves(starts[row]));
		expect(moving).toEqual(['placed', 'positioned']);
	});

	it('moves a popup it kept in place once the container changes again within the same root', () => {
		const kept = nextBrnPortalMount(starts.placed, sent['container-changed/other-root']);
		expect(kept.state).toEqual(starts.placed);
		const next = nextBrnPortalMount(kept.state, sent['container-changed']);
		expect([described(next.state), next.result]).toEqual(['placed in box', 'moved']);
	});
});
