import {
	type BrnTooltipCursorAt,
	type BrnTooltipCursorCommand,
	type BrnTooltipCursorEvent,
	type BrnTooltipCursorState,
	brnTooltipCursorOff,
	brnTooltipCursorPoint,
	nextBrnTooltipCursorState,
} from './brn-tooltip-cursor-model';

type Element = 'trigger' | 'other';
type State = BrnTooltipCursorState<Element>;
type Event = BrnTooltipCursorEvent<Element>;
type Row = State['kind'];
type Column =
	| 'tracked'
	| 'untracked'
	| 'on-trigger'
	| 'moved'
	| 'moved-over-popup'
	| 'moved-by-touch'
	| 'opened-by-pointer'
	| 'opened-by-focus'
	| 'opened-by-program'
	| 'opened-without-trigger'
	| 'close-started'
	| 'closed'
	| 'closed-kept';
type Outcome = readonly [State, ...BrnTooltipCursorCommand['type'][]];

const P: BrnTooltipCursorAt<Element> = { element: 'trigger', x: 10, y: 20 };
const Q: BrnTooltipCursorAt<Element> = { element: 'other', x: 30, y: 40 };
const MOVED_X = 50;
const MOVED_Y = 60;
const M: BrnTooltipCursorAt<Element> = { element: 'trigger', x: MOVED_X, y: MOVED_Y };
const P_ON_OTHER: BrnTooltipCursorAt<Element> = { ...P, element: 'other' };

const OFF: State = brnTooltipCursorOff();
const OFF_AT_TRIGGER: State = { kind: 'off-at-trigger' };
const offAtCursor = (element: Element): State => ({ kind: 'off-at-cursor', element });
const IDLE: State = { kind: 'idle' };
const aimed = (point: BrnTooltipCursorAt<Element>): State => ({ kind: 'aimed', point });
const ANCHORED: State = { kind: 'anchored-to-trigger' };
const listening = (element: Element): State => ({ kind: 'listening', element });
const parkedAtTrigger = (element: Element): State => ({ kind: 'parked-at-trigger', element });
const following = (point: BrnTooltipCursorAt<Element>): State => ({ kind: 'following', point });
const parked = (point: BrnTooltipCursorAt<Element>): State => ({ kind: 'parked', point });

const starts: { readonly [Key in Row]: State } = {
	off: OFF,
	'off-at-trigger': OFF_AT_TRIGGER,
	'off-at-cursor': offAtCursor('trigger'),
	idle: IDLE,
	aimed: aimed(P),
	'anchored-to-trigger': ANCHORED,
	listening: listening('trigger'),
	'parked-at-trigger': parkedAtTrigger('trigger'),
	following: following(P),
	parked: parked(P),
};

const columns: { readonly [Key in Column]: Event } = {
	tracked: { type: 'axis-changed', tracked: true },
	untracked: { type: 'axis-changed', tracked: false },
	'on-trigger': { type: 'pointer-on-trigger', point: Q },
	moved: { type: 'pointer-moved', x: MOVED_X, y: MOVED_Y, overPopup: false, mouse: true },
	'moved-over-popup': { type: 'pointer-moved', x: MOVED_X, y: MOVED_Y, overPopup: true, mouse: true },
	'moved-by-touch': { type: 'pointer-moved', x: MOVED_X, y: MOVED_Y, overPopup: false, mouse: false },
	'opened-by-pointer': { type: 'opened', via: 'pointer', element: 'other' },
	'opened-by-focus': { type: 'opened', via: 'focus', element: 'other' },
	'opened-by-program': { type: 'opened', via: 'program', element: 'other' },
	'opened-without-trigger': { type: 'opened', via: 'program', element: null },
	'close-started': { type: 'close-started' },
	closed: { type: 'closed', kept: false },
	'closed-kept': { type: 'closed', kept: true },
};

const eventTypes: { readonly [Type in Event['type']]: Type } = {
	'axis-changed': 'axis-changed',
	'pointer-on-trigger': 'pointer-on-trigger',
	'pointer-moved': 'pointer-moved',
	opened: 'opened',
	'close-started': 'close-started',
	closed: 'closed',
};

function unchanged(state: State): { readonly [Key in Column]: Outcome } {
	return {
		tracked: [state],
		untracked: [state],
		'on-trigger': [state],
		moved: [state],
		'moved-over-popup': [state],
		'moved-by-touch': [state],
		'opened-by-pointer': [state],
		'opened-by-focus': [state],
		'opened-by-program': [state],
		'opened-without-trigger': [state],
		'close-started': [state],
		closed: [state],
		'closed-kept': [state],
	};
}

const table: { readonly [Key in Row]: { readonly [Key in Column]: Outcome } } = {
	off: {
		...unchanged(OFF),
		tracked: [IDLE],
		'opened-by-pointer': [offAtCursor('other')],
		'opened-by-focus': [OFF_AT_TRIGGER],
		'opened-by-program': [offAtCursor('other')],
		'opened-without-trigger': [OFF_AT_TRIGGER],
	},
	'off-at-trigger': {
		...unchanged(OFF_AT_TRIGGER),
		tracked: [ANCHORED],
		'opened-by-pointer': [offAtCursor('other')],
		'opened-by-program': [offAtCursor('other')],
		'close-started': [OFF],
		closed: [OFF],
	},
	'off-at-cursor': {
		...unchanged(offAtCursor('trigger')),
		tracked: [listening('trigger'), 'listen-pointer'],
		'opened-by-pointer': [offAtCursor('other')],
		'opened-by-focus': [OFF_AT_TRIGGER],
		'opened-by-program': [offAtCursor('other')],
		'opened-without-trigger': [OFF_AT_TRIGGER],
		closed: [OFF],
	},
	idle: {
		...unchanged(IDLE),
		untracked: [OFF],
		'on-trigger': [aimed(Q)],
		'opened-by-pointer': [listening('other'), 'listen-pointer'],
		'opened-by-focus': [ANCHORED],
		'opened-by-program': [listening('other'), 'listen-pointer'],
		'opened-without-trigger': [ANCHORED],
	},
	aimed: {
		...unchanged(aimed(P)),
		untracked: [OFF],
		'on-trigger': [aimed(Q)],
		'opened-by-pointer': [following(P), 'listen-pointer'],
		'opened-by-focus': [ANCHORED],
		'opened-by-program': [following(P), 'listen-pointer'],
		'opened-without-trigger': [following(P), 'listen-pointer'],
	},
	'anchored-to-trigger': {
		...unchanged(ANCHORED),
		untracked: [OFF_AT_TRIGGER],
		'opened-by-pointer': [listening('other'), 'listen-pointer'],
		'opened-by-program': [listening('other'), 'listen-pointer'],
		'close-started': [IDLE],
		closed: [IDLE],
	},
	listening: {
		...unchanged(listening('trigger')),
		untracked: [offAtCursor('trigger'), 'stop-listening'],
		'on-trigger': [following(Q)],
		moved: [following(M)],
		'moved-over-popup': [parkedAtTrigger('trigger'), 'stop-listening'],
		'opened-by-pointer': [listening('other')],
		'opened-by-focus': [ANCHORED, 'stop-listening'],
		'opened-by-program': [listening('other')],
		closed: [IDLE, 'stop-listening'],
	},
	'parked-at-trigger': {
		...unchanged(parkedAtTrigger('trigger')),
		untracked: [offAtCursor('trigger')],
		'on-trigger': [following(Q), 'listen-pointer'],
		'opened-by-pointer': [parkedAtTrigger('other')],
		'opened-by-focus': [ANCHORED],
		'opened-by-program': [parkedAtTrigger('other')],
		closed: [IDLE],
	},
	following: {
		...unchanged(following(P)),
		untracked: [offAtCursor('trigger'), 'stop-listening'],
		'on-trigger': [following(Q)],
		moved: [following(M)],
		'moved-over-popup': [parked(P), 'stop-listening'],
		'opened-by-pointer': [following(P_ON_OTHER)],
		'opened-by-focus': [ANCHORED, 'stop-listening'],
		'opened-by-program': [following(P_ON_OTHER)],
		closed: [aimed(P), 'stop-listening'],
	},
	parked: {
		...unchanged(parked(P)),
		untracked: [offAtCursor('trigger')],
		'on-trigger': [following(Q), 'listen-pointer'],
		'opened-by-pointer': [parked(P_ON_OTHER)],
		'opened-by-focus': [ANCHORED],
		'opened-by-program': [parked(P_ON_OTHER)],
		closed: [aimed(P)],
	},
};

describe('the tooltip cursor model', () => {
	it('has a column for every event type', () => {
		const types = new Set(Object.values(columns).map((event) => event.type));
		expect([...types].sort()).toEqual(Object.keys(eventTypes).sort());
	});

	it('has a row for every state kind', () => {
		expect(Object.values(starts).map((state) => state.kind)).toEqual(Object.keys(table));
	});

	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it.each(Object.keys(columns) as Column[])('%s gives the listed state and commands', (column) => {
			const step = nextBrnTooltipCursorState(starts[row], columns[column]);
			expect([step.state, ...step.commands.map((command) => command.type)]).toEqual(table[row][column]);
		});
	});

	it('anchors to the point only while aimed, following or parked', () => {
		expect(brnTooltipCursorPoint(following(P))).toEqual(P);
		expect(brnTooltipCursorPoint(parked(P))).toEqual(P);
		expect(brnTooltipCursorPoint(aimed(P))).toEqual(P);
		expect(brnTooltipCursorPoint(listening('trigger'))).toBeNull();
		expect(brnTooltipCursorPoint(parkedAtTrigger('trigger'))).toBeNull();
	});

	it('follows again after the cursor came back to the trigger from the popup with no point yet', () => {
		const overPopup = nextBrnTooltipCursorState(listening('trigger'), columns['moved-over-popup']);
		const back = nextBrnTooltipCursorState(overPopup.state, columns['on-trigger']);
		const moved = nextBrnTooltipCursorState(back.state, columns.moved);
		expect(back.commands).toEqual([{ type: 'listen-pointer' }]);
		expect(moved.state).toEqual(following({ element: 'other', x: MOVED_X, y: MOVED_Y }));
	});

	it('follows a hover that reopens a focus-opened tooltip while it closes', () => {
		const closing = nextBrnTooltipCursorState(ANCHORED, columns['close-started']);
		const hovered = nextBrnTooltipCursorState(closing.state, columns['on-trigger']);
		const reopened = nextBrnTooltipCursorState(hovered.state, columns['opened-by-pointer']);
		expect(reopened.state).toEqual(following(Q));
		expect(reopened.commands).toEqual([{ type: 'listen-pointer' }]);
	});
});
