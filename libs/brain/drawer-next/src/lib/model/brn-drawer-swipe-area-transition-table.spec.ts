import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { describe, expect, it } from 'vitest';
import type { BrnDrawerSwipeSource } from './brn-drawer-model';
import {
	type BrnDrawerSwipeAreaContext,
	type BrnDrawerSwipeAreaEvent,
	type BrnDrawerSwipeAreaState,
	brnDrawerSwipeOpenThreshold,
	brnInitialDrawerSwipeArea,
	nextBrnDrawerSwipeArea,
} from './brn-drawer-swipe-area';
import {
	brnDrawerOppositeDirection,
	brnDrawerPointerInput,
	brnDrawerSwipeAreaEnabled,
	brnDrawerSwipeAreaSwiping,
	brnDrawerSwipeAreaVisual,
} from './brn-drawer-swipe-area-derived';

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
	scroller: false,
};

const pressedOnScroller: BrnDrawerSwipeAreaEvent = { ...pressed, scroller: true };

function moved(x: number, y: number, time: number, atScrollEdge = true): BrnDrawerSwipeAreaEvent {
	return { type: 'area-moved', source: mouse, pointer: at(x, y, time), atScrollEdge };
}

function after(events: readonly BrnDrawerSwipeAreaEvent[], context = closed): BrnDrawerSwipeAreaState {
	return events.reduce(
		(state, event) => nextBrnDrawerSwipeArea(state, event, context).state,
		brnInitialDrawerSwipeArea(),
	);
}

type Row =
	| 'idle'
	| 'swiping/unlocked'
	| 'swiping/open-axis'
	| 'swiping/cross-axis'
	| 'swiping/unlocked/scroller-in-control'
	| 'swiping/open-axis/scroller-yielded';
type Column =
	| 'area-pressed'
	| 'area-pressed/on-scroller'
	| 'area-moved'
	| 'area-moved/away-from-scroll-edge'
	| 'area-moved/other-source'
	| 'area-released'
	| 'area-released/short'
	| 'area-released/other-source'
	| 'area-moved-unpressed'
	| 'area-moved-unpressed/other-source'
	| 'area-moved-other-button'
	| 'area-moved-other-button/other-source'
	| 'area-cancelled'
	| 'area-cancelled/other-source'
	| 'area-disabled'
	| 'area-disabled/other-area';

const rows: Record<Row, BrnDrawerSwipeAreaState> = {
	idle: brnInitialDrawerSwipeArea(),
	'swiping/unlocked': after([pressed]),
	'swiping/open-axis': after([pressed, moved(10, 280, 16)]),
	'swiping/cross-axis': after([pressed, moved(40, 298, 16)]),
	'swiping/unlocked/scroller-in-control': after([pressedOnScroller]),
	'swiping/open-axis/scroller-yielded': after([pressedOnScroller, moved(10, 280, 16)]),
};

const columns: Record<Column, BrnDrawerSwipeAreaEvent> = {
	'area-pressed': pressed,
	'area-pressed/on-scroller': pressedOnScroller,
	'area-moved': moved(10, 250, 32),
	'area-moved/away-from-scroll-edge': moved(10, 250, 32, false),
	'area-moved/other-source': { type: 'area-moved', source: other, pointer: at(10, 250, 32), atScrollEdge: true },
	'area-released': { type: 'area-released', source: mouse, pointer: at(10, 150, 500) },
	'area-released/short': { type: 'area-released', source: mouse, pointer: at(10, 290, 500) },
	'area-released/other-source': { type: 'area-released', source: other, pointer: at(10, 150, 500) },
	'area-moved-unpressed': { type: 'area-moved-unpressed', source: mouse, pointer: at(10, 150, 500) },
	'area-moved-unpressed/other-source': { type: 'area-moved-unpressed', source: other, pointer: at(10, 150, 500) },
	'area-moved-other-button': { type: 'area-moved-other-button', source: mouse },
	'area-moved-other-button/other-source': { type: 'area-moved-other-button', source: other },
	'area-cancelled': { type: 'area-cancelled', source: mouse },
	'area-cancelled/other-source': { type: 'area-cancelled', source: other },
	'area-disabled': { type: 'area-disabled', area: 'area' },
	'area-disabled/other-area': { type: 'area-disabled', area: 'sibling' },
};

const table: Record<Row, Record<Column, string>> = {
	idle: {
		'area-pressed': 'swiping/unlocked | guard-swipe-started',
		'area-pressed/on-scroller': 'swiping/unlocked/scroller-in-control | guard-swipe-started',
		'area-moved': 'idle | ',
		'area-moved/away-from-scroll-edge': 'idle | ',
		'area-moved/other-source': 'idle | ',
		'area-released': 'idle | ',
		'area-released/short': 'idle | ',
		'area-released/other-source': 'idle | ',
		'area-moved-unpressed': 'idle | ',
		'area-moved-unpressed/other-source': 'idle | ',
		'area-moved-other-button': 'idle | ',
		'area-moved-other-button/other-source': 'idle | ',
		'area-cancelled': 'idle | ',
		'area-cancelled/other-source': 'idle | ',
		'area-disabled': 'idle | ',
		'area-disabled/other-area': 'idle | ',
	},
	'swiping/unlocked': {
		'area-pressed': 'swiping/unlocked | ',
		'area-pressed/on-scroller': 'swiping/unlocked | ',
		'area-moved': 'swiping/open-axis | open-drawer',
		'area-moved/away-from-scroll-edge': 'swiping/open-axis | open-drawer',
		'area-moved/other-source': 'swiping/unlocked | ',
		'area-released': 'idle | open-drawer guard-swipe-finished',
		'area-released/short': 'idle | guard-swipe-finished',
		'area-released/other-source': 'swiping/unlocked | ',
		'area-moved-unpressed': 'idle | open-drawer guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/unlocked | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/unlocked | ',
		'area-cancelled': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/unlocked | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/unlocked | ',
	},
	'swiping/open-axis': {
		'area-pressed': 'swiping/open-axis | ',
		'area-pressed/on-scroller': 'swiping/open-axis | ',
		'area-moved': 'swiping/open-axis | ',
		'area-moved/away-from-scroll-edge': 'swiping/open-axis | ',
		'area-moved/other-source': 'swiping/open-axis | ',
		'area-released': 'idle | guard-swipe-finished',
		'area-released/short': 'idle | close-drawer guard-swipe-finished',
		'area-released/other-source': 'swiping/open-axis | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/open-axis | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/open-axis | ',
		'area-cancelled': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/open-axis | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/open-axis | ',
	},
	'swiping/cross-axis': {
		'area-pressed': 'swiping/cross-axis | ',
		'area-pressed/on-scroller': 'swiping/cross-axis | ',
		'area-moved': 'swiping/cross-axis | ',
		'area-moved/away-from-scroll-edge': 'swiping/cross-axis | ',
		'area-moved/other-source': 'swiping/cross-axis | ',
		'area-released': 'idle | guard-swipe-finished',
		'area-released/short': 'idle | guard-swipe-finished',
		'area-released/other-source': 'swiping/cross-axis | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/cross-axis | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/cross-axis | ',
		'area-cancelled': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/cross-axis | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/cross-axis | ',
	},
	'swiping/unlocked/scroller-in-control': {
		'area-pressed': 'swiping/unlocked/scroller-in-control | ',
		'area-pressed/on-scroller': 'swiping/unlocked/scroller-in-control | ',
		'area-moved': 'swiping/open-axis/scroller-yielded | open-drawer',
		'area-moved/away-from-scroll-edge': 'swiping/open-axis/scroller-in-control | ',
		'area-moved/other-source': 'swiping/unlocked/scroller-in-control | ',
		'area-released': 'idle | guard-swipe-finished',
		'area-released/short': 'idle | guard-swipe-finished',
		'area-released/other-source': 'swiping/unlocked/scroller-in-control | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/unlocked/scroller-in-control | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/unlocked/scroller-in-control | ',
		'area-cancelled': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/unlocked/scroller-in-control | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/unlocked/scroller-in-control | ',
	},
	'swiping/open-axis/scroller-yielded': {
		'area-pressed': 'swiping/open-axis/scroller-yielded | ',
		'area-pressed/on-scroller': 'swiping/open-axis/scroller-yielded | ',
		'area-moved': 'swiping/open-axis/scroller-yielded | ',
		'area-moved/away-from-scroll-edge': 'swiping/open-axis/scroller-yielded | ',
		'area-moved/other-source': 'swiping/open-axis/scroller-yielded | ',
		'area-released': 'idle | guard-swipe-finished',
		'area-released/short': 'idle | close-drawer guard-swipe-finished',
		'area-released/other-source': 'swiping/open-axis/scroller-yielded | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/open-axis/scroller-yielded | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/open-axis/scroller-yielded | ',
		'area-cancelled': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'swiping/open-axis/scroller-yielded | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/open-axis/scroller-yielded | ',
	},
};

function described(state: BrnDrawerSwipeAreaState): string {
	if (state.kind === 'idle') return 'idle';
	return state.scroll === 'no-scroller' ? `swiping/${state.axis}` : `swiping/${state.axis}/${state.scroll}`;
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
			'area-pressed',
			'area-released',
		]);
	});

	it('ignores a press while the drawer is already open', () => {
		expect(nextBrnDrawerSwipeArea(brnInitialDrawerSwipeArea(), pressed, opened).state.kind).toBe('idle');
	});

	it('opens past half the popup size, or past 40px when the popup has no size', () => {
		expect(brnDrawerSwipeOpenThreshold(brnPx(200))).toBe(100);
		expect(brnDrawerSwipeOpenThreshold(brnPx(0))).toBe(40);
	});

	it('names the opposite of a direction', () => {
		expect((['up', 'down', 'left', 'right'] as const).map(brnDrawerOppositeDirection)).toEqual([
			'down',
			'up',
			'right',
			'left',
		]);
	});

	it('moves the open popup from its closed offset toward rest, damped past the popup size', () => {
		const movedTo = (y: number) => after([pressed, moved(10, y, 16)]);
		expect(brnDrawerSwipeAreaVisual(movedTo(250), opened)).toEqual({
			movement: { x: brnPx(0), y: brnPx(150) },
			progress: 0.25,
		});
		expect(brnDrawerSwipeAreaVisual(movedTo(0), opened)).toEqual({
			movement: { x: brnPx(0), y: brnPx(-10) },
			progress: 1,
		});
		expect(brnDrawerSwipeAreaVisual(movedTo(250), closed)).toBeNull();
		expect(brnDrawerSwipeAreaVisual(movedTo(250), { ...opened, popupHeight: brnPx(0) })).toBeNull();
	});

	it('enables an area while the drawer is closed or while that area swipes, never while disabled', () => {
		expect(brnDrawerSwipeAreaEnabled(false, false, false)).toBe(true);
		expect(brnDrawerSwipeAreaEnabled(false, true, false)).toBe(false);
		expect(brnDrawerSwipeAreaEnabled(false, true, true)).toBe(true);
		expect(brnDrawerSwipeAreaEnabled(true, false, false)).toBe(false);
		expect(brnDrawerSwipeAreaEnabled(true, true, true)).toBe(false);
	});

	it('reports a swipe only for the area that pressed', () => {
		expect(brnDrawerSwipeAreaSwiping(rows['swiping/unlocked'], 'area')).toBe(true);
		expect(brnDrawerSwipeAreaSwiping(rows['swiping/unlocked'], 'sibling')).toBe(false);
		expect(brnDrawerSwipeAreaSwiping(rows.idle, 'area')).toBe(false);
	});

	it('reads a pen as a pen and every other non-touch pointer as a mouse', () => {
		expect(['pen', 'mouse', ''].map(brnDrawerPointerInput)).toEqual(['pen', 'mouse', 'mouse']);
	});
});
