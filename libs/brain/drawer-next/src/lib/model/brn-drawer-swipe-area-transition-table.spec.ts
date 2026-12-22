import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { describe, expect, it } from 'vitest';
import type { BrnDrawerSwipeSource } from './brn-drawer-model';
import {
	type BrnDrawerSwipeAreaContext,
	type BrnDrawerSwipeAreaEvent,
	type BrnDrawerSwipeAreaState,
	brnInitialDrawerSwipeArea,
	nextBrnDrawerSwipeArea,
} from './brn-drawer-swipe-area';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };
const other: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 2 };
const closed: BrnDrawerSwipeAreaContext = { open: false, popupWidth: brnPx(300), popupHeight: brnPx(200) };
const opened: BrnDrawerSwipeAreaContext = { ...closed, open: true };

function at(x: number, y: number, time: number) {
	return { clientX: brnPx(x), clientY: brnPx(y), time: brnMs(time) };
}

const pressed: BrnDrawerSwipeAreaEvent = {
	type: 'area-pressed',
	area: 'area',
	trigger: toBrnTriggerId('area'),
	source: mouse,
	input: 'mouse',
	direction: 'up',
	pointer: at(10, 300, 0),
	scroller: { kind: 'not-observed' },
};

const pressedOnScroller: BrnDrawerSwipeAreaEvent = { ...pressed, scroller: { kind: 'observed', overflowing: true } };

function moved(x: number, y: number, time: number, atScrollEdge = true): BrnDrawerSwipeAreaEvent {
	return {
		type: 'area-moved',
		source: mouse,
		pointer: at(x, y, time),
		scrollEdge: { kind: 'observed', atScrollEdge },
	};
}

function after(
	events: readonly BrnDrawerSwipeAreaEvent[],
	context = closed,
	from = brnInitialDrawerSwipeArea(),
): BrnDrawerSwipeAreaState {
	return events.reduce((state, event) => nextBrnDrawerSwipeArea(state, event, context).state, from);
}

type Row =
	| 'idle'
	| 'swiping/unlocked'
	| 'swiping/open-axis'
	| 'swiping/cross-axis'
	| 'swiping/unlocked/scroller-in-control'
	| 'swiping/open-axis/scroller-in-control'
	| 'swiping/open-axis/scroller-yielded';
type Column =
	| 'area-pressed'
	| 'area-pressed/on-scroller'
	| 'area-moved'
	| 'area-moved/away-from-scroll-edge'
	| 'area-moved/edge-not-observed'
	| 'area-moved/other-source'
	| 'area-released'
	| 'area-released/short'
	| 'area-released/other-source'
	| 'area-moved-unpressed'
	| 'area-moved-unpressed/other-source'
	| 'area-moved-other-button'
	| 'area-moved-other-button/other-source'
	| 'area-cancelled'
	| 'area-cancelled/flick'
	| 'area-cancelled/other-source'
	| 'area-disabled'
	| 'area-disabled/other-area'
	| 'area-popup-mounted';

const rows: Record<Row, BrnDrawerSwipeAreaState> = {
	idle: brnInitialDrawerSwipeArea(),
	'swiping/unlocked': after([pressed]),
	'swiping/open-axis': after([pressed, moved(10, 280, 16)]),
	'swiping/cross-axis': after([pressed, moved(40, 298, 16)]),
	'swiping/unlocked/scroller-in-control': after([pressedOnScroller]),
	'swiping/open-axis/scroller-in-control': after([pressedOnScroller, moved(10, 150, 16, false)]),
	'swiping/open-axis/scroller-yielded': after([pressedOnScroller, moved(10, 280, 16)]),
};

const columns: Record<Column, BrnDrawerSwipeAreaEvent> = {
	'area-pressed': pressed,
	'area-pressed/on-scroller': pressedOnScroller,
	'area-moved': moved(10, 250, 32),
	'area-moved/away-from-scroll-edge': moved(10, 250, 32, false),
	'area-moved/edge-not-observed': {
		type: 'area-moved',
		source: mouse,
		pointer: at(10, 250, 32),
		scrollEdge: { kind: 'not-observed' },
	},
	'area-moved/other-source': {
		type: 'area-moved',
		source: other,
		pointer: at(10, 250, 32),
		scrollEdge: { kind: 'not-observed' },
	},
	'area-released': { type: 'area-released', source: mouse, pointer: at(10, 150, 500) },
	'area-released/short': { type: 'area-released', source: mouse, pointer: at(10, 290, 500) },
	'area-released/other-source': { type: 'area-released', source: other, pointer: at(10, 150, 500) },
	'area-moved-unpressed': { type: 'area-moved-unpressed', source: mouse, pointer: at(10, 150, 500) },
	'area-moved-unpressed/other-source': { type: 'area-moved-unpressed', source: other, pointer: at(10, 150, 500) },
	'area-moved-other-button': { type: 'area-moved-other-button', source: mouse },
	'area-moved-other-button/other-source': { type: 'area-moved-other-button', source: other },
	'area-cancelled': { type: 'area-cancelled', source: mouse, time: brnMs(500) },
	'area-cancelled/flick': { type: 'area-cancelled', source: mouse, time: brnMs(20) },
	'area-cancelled/other-source': { type: 'area-cancelled', source: other, time: brnMs(500) },
	'area-disabled': { type: 'area-disabled', area: 'area' },
	'area-disabled/other-area': { type: 'area-disabled', area: 'sibling' },
	'area-popup-mounted': {
		type: 'area-popup-mounted',
		popupTransform: { kind: 'observed', translation: { x: brnPx(0), y: brnPx(60) } },
	},
};

const table: Record<Row, Record<Column, string>> = {
	idle: {
		'area-pressed': 'swiping/unlocked | guard-swipe-started',
		'area-pressed/on-scroller': 'swiping/unlocked/scroller-in-control | guard-swipe-started',
		'area-moved': 'idle | ',
		'area-moved/away-from-scroll-edge': 'idle | ',
		'area-moved/edge-not-observed': 'idle | ',
		'area-moved/other-source': 'idle | ',
		'area-released': 'idle | ',
		'area-released/short': 'idle | ',
		'area-released/other-source': 'idle | ',
		'area-moved-unpressed': 'idle | ',
		'area-moved-unpressed/other-source': 'idle | ',
		'area-moved-other-button': 'idle | ',
		'area-moved-other-button/other-source': 'idle | ',
		'area-cancelled': 'idle | ',
		'area-cancelled/flick': 'idle | ',
		'area-cancelled/other-source': 'idle | ',
		'area-disabled': 'idle | ',
		'area-disabled/other-area': 'idle | ',
		'area-popup-mounted': 'idle | ',
	},
	'swiping/unlocked': {
		'area-pressed': 'swiping/unlocked | ',
		'area-pressed/on-scroller': 'swiping/unlocked | ',
		'area-moved': 'swiping/open-axis | open-drawer',
		'area-moved/away-from-scroll-edge': 'swiping/open-axis | open-drawer',
		'area-moved/edge-not-observed': 'swiping/open-axis | open-drawer',
		'area-moved/other-source': 'swiping/unlocked | ',
		'area-released': 'idle | open-drawer guard-swipe-finished',
		'area-released/short': 'idle | guard-swipe-finished',
		'area-released/other-source': 'swiping/unlocked | ',
		'area-moved-unpressed': 'idle | open-drawer guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/unlocked | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/unlocked | ',
		'area-cancelled': 'idle | guard-swipe-finished',
		'area-cancelled/flick': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/unlocked | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/unlocked | ',
		'area-popup-mounted': 'swiping/unlocked | ',
	},
	'swiping/open-axis': {
		'area-pressed': 'swiping/open-axis | ',
		'area-pressed/on-scroller': 'swiping/open-axis | ',
		'area-moved': 'swiping/open-axis | ',
		'area-moved/away-from-scroll-edge': 'swiping/open-axis | ',
		'area-moved/edge-not-observed': 'swiping/open-axis | ',
		'area-moved/other-source': 'swiping/open-axis | ',
		'area-released': 'idle | guard-swipe-finished',
		'area-released/short': 'idle | close-drawer guard-swipe-finished',
		'area-released/other-source': 'swiping/open-axis | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/open-axis | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/open-axis | ',
		'area-cancelled': 'idle | close-drawer guard-swipe-finished',
		'area-cancelled/flick': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/open-axis | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/open-axis | ',
		'area-popup-mounted': 'swiping/open-axis/closed:60 | ',
	},
	'swiping/cross-axis': {
		'area-pressed': 'swiping/cross-axis | ',
		'area-pressed/on-scroller': 'swiping/cross-axis | ',
		'area-moved': 'swiping/cross-axis | ',
		'area-moved/away-from-scroll-edge': 'swiping/cross-axis | ',
		'area-moved/edge-not-observed': 'swiping/cross-axis | ',
		'area-moved/other-source': 'swiping/cross-axis | ',
		'area-released': 'idle | guard-swipe-finished',
		'area-released/short': 'idle | guard-swipe-finished',
		'area-released/other-source': 'swiping/cross-axis | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/cross-axis | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/cross-axis | ',
		'area-cancelled': 'idle | guard-swipe-finished',
		'area-cancelled/flick': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/cross-axis | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/cross-axis | ',
		'area-popup-mounted': 'swiping/cross-axis | ',
	},
	'swiping/unlocked/scroller-in-control': {
		'area-pressed': 'swiping/unlocked/scroller-in-control | ',
		'area-pressed/on-scroller': 'swiping/unlocked/scroller-in-control | ',
		'area-moved': 'swiping/open-axis/scroller-yielded | open-drawer',
		'area-moved/away-from-scroll-edge': 'swiping/open-axis/scroller-in-control | ',
		'area-moved/edge-not-observed': 'swiping/open-axis/scroller-in-control | ',
		'area-moved/other-source': 'swiping/unlocked/scroller-in-control | ',
		'area-released': 'idle | guard-swipe-finished',
		'area-released/short': 'idle | guard-swipe-finished',
		'area-released/other-source': 'swiping/unlocked/scroller-in-control | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/unlocked/scroller-in-control | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/unlocked/scroller-in-control | ',
		'area-cancelled': 'idle | guard-swipe-finished',
		'area-cancelled/flick': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/unlocked/scroller-in-control | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/unlocked/scroller-in-control | ',
		'area-popup-mounted': 'swiping/unlocked/scroller-in-control | ',
	},
	'swiping/open-axis/scroller-in-control': {
		'area-pressed': 'swiping/open-axis/scroller-in-control | ',
		'area-pressed/on-scroller': 'swiping/open-axis/scroller-in-control | ',
		'area-moved': 'swiping/open-axis/scroller-in-control | ',
		'area-moved/away-from-scroll-edge': 'swiping/open-axis/scroller-in-control | ',
		'area-moved/edge-not-observed': 'swiping/open-axis/scroller-in-control | ',
		'area-moved/other-source': 'swiping/open-axis/scroller-in-control | ',
		'area-released': 'idle | guard-swipe-finished',
		'area-released/short': 'idle | guard-swipe-finished',
		'area-released/other-source': 'swiping/open-axis/scroller-in-control | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/open-axis/scroller-in-control | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/open-axis/scroller-in-control | ',
		'area-cancelled': 'idle | guard-swipe-finished',
		'area-cancelled/flick': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/open-axis/scroller-in-control | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/open-axis/scroller-in-control | ',
		'area-popup-mounted': 'swiping/open-axis/scroller-in-control | ',
	},
	'swiping/open-axis/scroller-yielded': {
		'area-pressed': 'swiping/open-axis/scroller-yielded | ',
		'area-pressed/on-scroller': 'swiping/open-axis/scroller-yielded | ',
		'area-moved': 'swiping/open-axis/scroller-yielded | ',
		'area-moved/away-from-scroll-edge': 'swiping/open-axis/scroller-yielded | ',
		'area-moved/edge-not-observed': 'swiping/open-axis/scroller-yielded | ',
		'area-moved/other-source': 'swiping/open-axis/scroller-yielded | ',
		'area-released': 'idle | guard-swipe-finished',
		'area-released/short': 'idle | close-drawer guard-swipe-finished',
		'area-released/other-source': 'swiping/open-axis/scroller-yielded | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/open-axis/scroller-yielded | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/open-axis/scroller-yielded | ',
		'area-cancelled': 'idle | close-drawer guard-swipe-finished',
		'area-cancelled/flick': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/open-axis/scroller-yielded | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/open-axis/scroller-yielded | ',
		'area-popup-mounted': 'swiping/open-axis/scroller-yielded/closed:60 | ',
	},
};

function described(state: BrnDrawerSwipeAreaState): string {
	if (state.kind === 'idle') return 'idle';
	const scroll = state.scroll === 'no-scroller' ? '' : `/${state.scroll}`;
	return `swiping/${state.axis}${scroll}${state.closed.kind === 'resolved' ? `/closed:${state.closed.offset}` : ''}`;
}

function contextFor(row: Row): BrnDrawerSwipeAreaContext {
	return row === 'swiping/open-axis' || row === 'swiping/open-axis/scroller-yielded' ? opened : closed;
}

describe('BrnDrawer swipe area transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		const step = nextBrnDrawerSwipeArea(rows[row], columns[column], contextFor(row));
		expect(`${described(step.state)} | ${step.commands.map((command) => command.type).join(' ')}`).toBe(
			table[row][column],
		);
	});

	it('lists every state kind and axis as a row and every event type as a column', () => {
		expect(Object.values(rows).map(described)).toEqual(Object.keys(rows));
		expect([...new Set(Object.values(columns).map((event) => event.type))].sort()).toEqual([
			'area-cancelled',
			'area-disabled',
			'area-moved',
			'area-moved-other-button',
			'area-moved-unpressed',
			'area-popup-mounted',
			'area-pressed',
			'area-released',
		]);
	});

	it.each<readonly [string, BrnDrawerSwipeAreaState, BrnDrawerSwipeAreaContext, string]>([
		['past the threshold', after([pressed, moved(10, 150, 16)]), opened, 'guard-swipe-finished'],
		['of a refused opening, short', after([pressed, moved(10, 280, 16)]), closed, 'guard-swipe-finished'],
		[
			'of a refused opening, past the threshold',
			after([pressed, moved(10, 150, 16)]),
			closed,
			'open-drawer guard-swipe-finished',
		],
		[
			'of a drawer that something else opened',
			after([moved(10, 280, 16)], opened, after([pressed])),
			opened,
			'guard-swipe-finished',
		],
	])('decides a cancel %s', (_, state, context, commands) => {
		const step = nextBrnDrawerSwipeArea(state, columns['area-cancelled'], context);
		expect([step.state.kind, step.commands.map((command) => command.type).join(' ')]).toEqual(['idle', commands]);
	});

	it('ignores a press while the drawer is already open', () => {
		expect(nextBrnDrawerSwipeArea(brnInitialDrawerSwipeArea(), pressed, opened).state.kind).toBe('idle');
	});
});
