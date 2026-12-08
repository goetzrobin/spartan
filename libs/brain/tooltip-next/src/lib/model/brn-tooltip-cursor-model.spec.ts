import {
	type BrnTooltipCursorCommand,
	type BrnTooltipCursorEvent,
	type BrnTooltipCursorState,
	brnTooltipCursorOff,
	brnTooltipCursorPoint,
	nextBrnTooltipCursorState,
} from './brn-tooltip-cursor-model';

type Element = 'trigger';
type Row = BrnTooltipCursorState<Element>['kind'];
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
	| 'closed'
	| 'closed-kept';
type Outcome = readonly [Row, ...BrnTooltipCursorCommand['type'][]];

const P = { element: 'trigger', x: 10, y: 20 } as const;
const Q = { element: 'trigger', x: 30, y: 40 } as const;

const starts: { readonly [Key in Row]: BrnTooltipCursorState<Element> } = {
	off: brnTooltipCursorOff(),
	idle: { kind: 'idle' },
	aimed: { kind: 'aimed', point: P },
	'anchored-to-trigger': { kind: 'anchored-to-trigger' },
	listening: { kind: 'listening' },
	following: { kind: 'following', point: P },
	parked: { kind: 'parked', point: P },
};

const columns: { readonly [Key in Column]: BrnTooltipCursorEvent<Element> } = {
	tracked: { type: 'axis-changed', tracked: true },
	untracked: { type: 'axis-changed', tracked: false },
	'on-trigger': { type: 'pointer-on-trigger', point: Q },
	moved: { type: 'pointer-moved', point: Q, overPopup: false, mouse: true },
	'moved-over-popup': { type: 'pointer-moved', point: Q, overPopup: true, mouse: true },
	'moved-by-touch': { type: 'pointer-moved', point: Q, overPopup: false, mouse: false },
	'opened-by-pointer': { type: 'opened', via: 'pointer' },
	'opened-by-focus': { type: 'opened', via: 'focus' },
	'opened-by-program': { type: 'opened', via: 'program' },
	closed: { type: 'closed', kept: false },
	'closed-kept': { type: 'closed', kept: true },
};

const table: { readonly [Key in Row]: { readonly [Key in Column]: Outcome } } = {
	off: {
		tracked: ['idle'],
		untracked: ['off'],
		'on-trigger': ['off'],
		moved: ['off'],
		'moved-over-popup': ['off'],
		'moved-by-touch': ['off'],
		'opened-by-pointer': ['off'],
		'opened-by-focus': ['off'],
		'opened-by-program': ['off'],
		closed: ['off'],
		'closed-kept': ['off'],
	},
	idle: {
		tracked: ['idle'],
		untracked: ['off'],
		'on-trigger': ['aimed'],
		moved: ['idle'],
		'moved-over-popup': ['idle'],
		'moved-by-touch': ['idle'],
		'opened-by-pointer': ['listening', 'listen-pointer'],
		'opened-by-focus': ['anchored-to-trigger'],
		'opened-by-program': ['listening', 'listen-pointer'],
		closed: ['idle'],
		'closed-kept': ['idle'],
	},
	aimed: {
		tracked: ['aimed'],
		untracked: ['off'],
		'on-trigger': ['aimed'],
		moved: ['aimed'],
		'moved-over-popup': ['aimed'],
		'moved-by-touch': ['aimed'],
		'opened-by-pointer': ['following', 'listen-pointer'],
		'opened-by-focus': ['anchored-to-trigger'],
		'opened-by-program': ['following', 'listen-pointer'],
		closed: ['aimed'],
		'closed-kept': ['aimed'],
	},
	'anchored-to-trigger': {
		tracked: ['anchored-to-trigger'],
		untracked: ['off'],
		'on-trigger': ['anchored-to-trigger'],
		moved: ['anchored-to-trigger'],
		'moved-over-popup': ['anchored-to-trigger'],
		'moved-by-touch': ['anchored-to-trigger'],
		'opened-by-pointer': ['listening', 'listen-pointer'],
		'opened-by-focus': ['anchored-to-trigger'],
		'opened-by-program': ['listening', 'listen-pointer'],
		closed: ['idle'],
		'closed-kept': ['idle'],
	},
	listening: {
		tracked: ['listening'],
		untracked: ['off', 'stop-listening'],
		'on-trigger': ['following'],
		moved: ['following'],
		'moved-over-popup': ['idle', 'stop-listening'],
		'moved-by-touch': ['listening'],
		'opened-by-pointer': ['listening'],
		'opened-by-focus': ['anchored-to-trigger', 'stop-listening'],
		'opened-by-program': ['listening'],
		closed: ['idle', 'stop-listening'],
		'closed-kept': ['listening'],
	},
	following: {
		tracked: ['following'],
		untracked: ['off', 'stop-listening'],
		'on-trigger': ['following'],
		moved: ['following'],
		'moved-over-popup': ['parked', 'stop-listening'],
		'moved-by-touch': ['following'],
		'opened-by-pointer': ['following'],
		'opened-by-focus': ['anchored-to-trigger', 'stop-listening'],
		'opened-by-program': ['following'],
		closed: ['aimed', 'stop-listening'],
		'closed-kept': ['following'],
	},
	parked: {
		tracked: ['parked'],
		untracked: ['off'],
		'on-trigger': ['following', 'listen-pointer'],
		moved: ['parked'],
		'moved-over-popup': ['parked'],
		'moved-by-touch': ['parked'],
		'opened-by-pointer': ['parked'],
		'opened-by-focus': ['anchored-to-trigger'],
		'opened-by-program': ['parked'],
		closed: ['aimed'],
		'closed-kept': ['parked'],
	},
};

describe('the tooltip cursor model', () => {
	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it.each(Object.keys(columns) as Column[])('%s gives the listed state and commands', (column) => {
			const step = nextBrnTooltipCursorState(starts[row], columns[column]);
			expect([step.state.kind, ...step.commands.map((command) => command.type)]).toEqual(table[row][column]);
		});
	});

	it('moves the point with the cursor while following, and keeps it once parked over the popup', () => {
		const moved = nextBrnTooltipCursorState(starts.following, columns.moved);
		expect(brnTooltipCursorPoint(moved.state)).toEqual(Q);
		const parked = nextBrnTooltipCursorState(starts.following, columns['moved-over-popup']);
		expect(brnTooltipCursorPoint(parked.state)).toEqual(P);
	});

	it('keeps the last point through a close, and forgets it on a focus open', () => {
		const closed = nextBrnTooltipCursorState(starts.following, columns.closed);
		expect(brnTooltipCursorPoint(closed.state)).toEqual(P);
		const focused = nextBrnTooltipCursorState(closed.state, columns['opened-by-focus']);
		expect(brnTooltipCursorPoint(focused.state)).toBeNull();
	});

	it('takes the point from the trigger the pointer is on', () => {
		const aimed = nextBrnTooltipCursorState(starts.idle, columns['on-trigger']);
		expect(brnTooltipCursorPoint(aimed.state)).toEqual(Q);
	});
});
