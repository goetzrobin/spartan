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
import type {
	BrnDrawerSwipeAreaScrollEdgeReading,
	BrnDrawerSwipeAreaScrollerReading,
} from './brn-drawer-swipe-area-scroll';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };
const otherMouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 2 };
const finger: BrnDrawerSwipeSource = { kind: 'touch', touchId: 1 };
const otherFinger: BrnDrawerSwipeSource = { kind: 'touch', touchId: 2 };
const closed: BrnDrawerSwipeAreaContext = { open: false, popupWidth: brnPx(300), popupHeight: brnPx(200) };
const opened: BrnDrawerSwipeAreaContext = { ...closed, open: true };

const NOT_OBSERVED: BrnDrawerSwipeAreaScrollerReading = { kind: 'not-observed' };
const PLAIN: BrnDrawerSwipeAreaScrollerReading = { kind: 'observed', overflowing: false, crossAxisTarget: false };
const ON_SCROLLER: BrnDrawerSwipeAreaScrollerReading = { ...PLAIN, overflowing: true };
const OVER_CROSS_AXIS: BrnDrawerSwipeAreaScrollerReading = { ...PLAIN, crossAxisTarget: true };
const OVER_BOTH: BrnDrawerSwipeAreaScrollerReading = { ...ON_SCROLLER, crossAxisTarget: true };

function at(x: number, y: number, time: number) {
	return { clientX: brnPx(x), clientY: brnPx(y), time: brnMs(time) };
}

function pressed(
	source: BrnDrawerSwipeSource,
	scroller: BrnDrawerSwipeAreaScrollerReading,
	area = 'area',
	overControl = false,
): Pressed {
	return {
		type: 'area-pressed',
		area,
		trigger: toBrnTriggerId(area),
		source,
		input: source.kind === 'touch' ? 'touch' : 'mouse',
		direction: 'up',
		pointer: at(10, 300, 0),
		overControl,
		scroller,
	};
}

type Pressed = Extract<BrnDrawerSwipeAreaEvent, { readonly type: 'area-pressed' }>;
type Moved = Extract<BrnDrawerSwipeAreaEvent, { readonly type: 'area-moved' }>;

function moved(
	source: BrnDrawerSwipeSource,
	x: number,
	y: number,
	time: number,
	scrollEdge: BrnDrawerSwipeAreaScrollEdgeReading = { kind: 'observed', atScrollEdge: true },
): Moved {
	return {
		type: 'area-moved',
		area: 'area',
		source,
		pointer: at(x, y, time),
		overControl: false,
		defaultPrevented: false,
		scrollEdge,
	};
}

function movedOverControl(source: BrnDrawerSwipeSource, x: number, y: number, time: number): Moved {
	return { ...moved(source, x, y, time), overControl: true };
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
	| 'touch awaiting-axis'
	| 'touch awaiting-axis/over-scroller'
	| 'touch awaiting-scroll-edge'
	| 'touch awaiting-clear-point'
	| 'pointer awaiting-clear-point'
	| 'touch left-to-browser'
	| 'touch swiping/unlocked'
	| 'touch swiping/opened'
	| 'pointer swiping/unlocked'
	| 'pointer swiping/opened';

type Column =
	| 'area-pressed'
	| 'area-pressed/again'
	| 'area-pressed/on-scroller'
	| 'area-pressed/over-cross-axis'
	| 'area-pressed/sibling-area'
	| 'area-pressed/over-control'
	| 'area-moved'
	| 'area-moved/away-from-scroll-edge'
	| 'area-moved/edge-not-observed'
	| 'area-moved/sideways'
	| 'area-moved/other-source'
	| 'area-moved/other-area'
	| 'area-moved-with-two-fingers'
	| 'area-moved/over-control'
	| 'area-moved/prevented'
	| 'area-released'
	| 'area-released/flick'
	| 'area-released/other-source'
	| 'area-released/other-area'
	| 'area-moved-unpressed'
	| 'area-moved-unpressed/short'
	| 'area-moved-unpressed/other-source'
	| 'area-moved-unpressed/other-area'
	| 'area-moved-other-button'
	| 'area-moved-other-button/other-source'
	| 'area-moved-other-button/other-area'
	| 'area-cancelled'
	| 'area-cancelled/flick'
	| 'area-cancelled/other-source'
	| 'area-cancelled/other-area'
	| 'area-disabled'
	| 'area-disabled/other-area'
	| 'drawer-opened'
	| 'area-popup-mounted';

interface RowStart {
	readonly state: BrnDrawerSwipeAreaState;
	readonly source: BrnDrawerSwipeSource;
	readonly other: BrnDrawerSwipeSource;
	readonly context: BrnDrawerSwipeAreaContext;
}

const byPointer = { source: mouse, other: otherMouse, context: closed };
const byTouch = { source: finger, other: otherFinger, context: closed };

const rows: Record<Row, RowStart> = {
	idle: { ...byPointer, state: brnInitialDrawerSwipeArea() },
	'touch awaiting-axis': { ...byTouch, state: after([pressed(finger, OVER_CROSS_AXIS)]) },
	'touch awaiting-axis/over-scroller': { ...byTouch, state: after([pressed(finger, OVER_BOTH)]) },
	'touch awaiting-scroll-edge': { ...byTouch, state: after([pressed(finger, ON_SCROLLER)]) },
	'touch awaiting-clear-point': { ...byTouch, state: after([pressed(finger, PLAIN, 'area', true)]) },
	'pointer awaiting-clear-point': { ...byPointer, state: after([pressed(mouse, NOT_OBSERVED, 'area', true)]) },
	'touch left-to-browser': { ...byTouch, state: after([pressed(finger, OVER_CROSS_AXIS), moved(finger, 40, 298, 16)]) },
	'touch swiping/unlocked': { ...byTouch, state: after([pressed(finger, PLAIN)]) },
	'touch swiping/opened': {
		...byTouch,
		state: after([pressed(finger, PLAIN), moved(finger, 10, 280, 16)]),
		context: opened,
	},
	'pointer swiping/unlocked': { ...byPointer, state: after([pressed(mouse, NOT_OBSERVED)]) },
	'pointer swiping/opened': {
		...byPointer,
		state: after([pressed(mouse, NOT_OBSERVED), moved(mouse, 10, 280, 16)]),
		context: opened,
	},
};

function columnsFor({ source, other }: RowStart): Record<Column, BrnDrawerSwipeAreaEvent> {
	return {
		'area-pressed': pressed(other, PLAIN),
		'area-pressed/again': pressed(source, PLAIN),
		'area-pressed/on-scroller': pressed(other, ON_SCROLLER),
		'area-pressed/over-cross-axis': pressed(other, OVER_CROSS_AXIS),
		'area-pressed/sibling-area': pressed(other, PLAIN, 'sibling'),
		'area-pressed/over-control': pressed(other, PLAIN, 'area', true),
		'area-moved': moved(source, 10, 250, 32),
		'area-moved/away-from-scroll-edge': moved(source, 10, 250, 32, { kind: 'observed', atScrollEdge: false }),
		'area-moved/edge-not-observed': moved(source, 10, 250, 32, { kind: 'not-observed' }),
		'area-moved/sideways': moved(source, 40, 298, 32),
		'area-moved/other-source': moved(other, 10, 250, 32),
		'area-moved/other-area': { ...moved(source, 10, 250, 32), area: 'sibling' },
		'area-moved-with-two-fingers': {
			type: 'area-moved-with-two-fingers',
			area: 'area',
			source,
			pointer: at(10, 250, 32),
		},
		'area-moved/over-control': movedOverControl(source, 10, 250, 32),
		'area-moved/prevented': { ...moved(source, 10, 250, 32), defaultPrevented: true },
		'area-released': { type: 'area-released', area: 'area', source, time: brnMs(500) },
		'area-released/flick': { type: 'area-released', area: 'area', source, time: brnMs(20) },
		'area-released/other-source': { type: 'area-released', area: 'area', source: other, time: brnMs(500) },
		'area-released/other-area': { type: 'area-released', area: 'sibling', source, time: brnMs(500) },
		'area-moved-unpressed': { type: 'area-moved-unpressed', area: 'area', source, pointer: at(10, 150, 500) },
		'area-moved-unpressed/short': { type: 'area-moved-unpressed', area: 'area', source, pointer: at(10, 290, 500) },
		'area-moved-unpressed/other-source': {
			type: 'area-moved-unpressed',
			area: 'area',
			source: other,
			pointer: at(10, 150, 500),
		},
		'area-moved-unpressed/other-area': {
			type: 'area-moved-unpressed',
			area: 'sibling',
			source,
			pointer: at(10, 150, 500),
		},
		'area-moved-other-button': { type: 'area-moved-other-button', area: 'area', source },
		'area-moved-other-button/other-source': { type: 'area-moved-other-button', area: 'area', source: other },
		'area-moved-other-button/other-area': { type: 'area-moved-other-button', area: 'sibling', source },
		'area-cancelled': { type: 'area-cancelled', area: 'area', source, time: brnMs(500) },
		'area-cancelled/flick': { type: 'area-cancelled', area: 'area', source, time: brnMs(20) },
		'area-cancelled/other-source': { type: 'area-cancelled', area: 'area', source: other, time: brnMs(500) },
		'area-cancelled/other-area': { type: 'area-cancelled', area: 'sibling', source, time: brnMs(500) },
		'area-disabled': { type: 'area-disabled', area: 'area' },
		'area-disabled/other-area': { type: 'area-disabled', area: 'sibling' },
		'drawer-opened': { type: 'drawer-opened' },
		'area-popup-mounted': {
			type: 'area-popup-mounted',
			popupTransform: { kind: 'observed', translation: { x: brnPx(0), y: brnPx(60) } },
		},
	};
}

const table: Record<Row, Record<Column, string>> = {
	idle: {
		'area-pressed': 'swiping/unlocked/other | guard-swipe-started capture-pointer',
		'area-pressed/again': 'swiping/unlocked | guard-swipe-started capture-pointer',
		'area-pressed/on-scroller': 'awaiting-scroll-edge/other | ',
		'area-pressed/over-cross-axis': 'awaiting-axis/other | ',
		'area-pressed/sibling-area': 'swiping/unlocked/other | guard-swipe-started capture-pointer',
		'area-pressed/over-control': 'awaiting-clear-point/other | ',
		'area-moved': 'idle | ',
		'area-moved/away-from-scroll-edge': 'idle | ',
		'area-moved/edge-not-observed': 'idle | ',
		'area-moved/sideways': 'idle | ',
		'area-moved/other-source': 'idle | ',
		'area-moved/other-area': 'idle | ',
		'area-moved-with-two-fingers': 'idle | ',
		'area-moved/over-control': 'idle | ',
		'area-moved/prevented': 'idle | ',
		'area-released': 'idle | ',
		'area-released/flick': 'idle | ',
		'area-released/other-source': 'idle | ',
		'area-released/other-area': 'idle | ',
		'area-moved-unpressed': 'idle | ',
		'area-moved-unpressed/short': 'idle | ',
		'area-moved-unpressed/other-source': 'idle | ',
		'area-moved-unpressed/other-area': 'idle | ',
		'area-moved-other-button': 'idle | ',
		'area-moved-other-button/other-source': 'idle | ',
		'area-moved-other-button/other-area': 'idle | ',
		'area-cancelled': 'idle | ',
		'area-cancelled/flick': 'idle | ',
		'area-cancelled/other-source': 'idle | ',
		'area-cancelled/other-area': 'idle | ',
		'area-disabled': 'idle | ',
		'area-disabled/other-area': 'idle | ',
		'drawer-opened': 'idle | ',
		'area-popup-mounted': 'idle | ',
	},
	'touch awaiting-axis': {
		'area-pressed': 'swiping/unlocked/other | guard-swipe-started',
		'area-pressed/again': 'swiping/unlocked | guard-swipe-started',
		'area-pressed/on-scroller': 'awaiting-scroll-edge/other | ',
		'area-pressed/over-cross-axis': 'awaiting-axis/other | ',
		'area-pressed/sibling-area': 'swiping/unlocked/other | guard-swipe-started',
		'area-pressed/over-control': 'awaiting-clear-point/other | ',
		'area-moved': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/away-from-scroll-edge': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/edge-not-observed': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/sideways': 'left-to-browser | ',
		'area-moved/other-source': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/other-area': 'awaiting-axis | ',
		'area-moved-with-two-fingers': 'awaiting-axis | ',
		'area-moved/over-control': 'awaiting-clear-point | ',
		'area-moved/prevented': 'swiping/opened | guard-swipe-started open-drawer',
		'area-released': 'idle | ',
		'area-released/flick': 'idle | ',
		'area-released/other-source': 'idle | ',
		'area-released/other-area': 'awaiting-axis | ',
		'area-moved-unpressed': 'awaiting-axis | ',
		'area-moved-unpressed/short': 'awaiting-axis | ',
		'area-moved-unpressed/other-source': 'awaiting-axis | ',
		'area-moved-unpressed/other-area': 'awaiting-axis | ',
		'area-moved-other-button': 'idle | ',
		'area-moved-other-button/other-source': 'awaiting-axis | ',
		'area-moved-other-button/other-area': 'awaiting-axis | ',
		'area-cancelled': 'idle | ',
		'area-cancelled/flick': 'idle | ',
		'area-cancelled/other-source': 'idle | ',
		'area-cancelled/other-area': 'awaiting-axis | ',
		'area-disabled': 'idle | ',
		'area-disabled/other-area': 'awaiting-axis | ',
		'drawer-opened': 'idle | ',
		'area-popup-mounted': 'awaiting-axis | ',
	},
	'touch awaiting-axis/over-scroller': {
		'area-pressed': 'swiping/unlocked/other | guard-swipe-started',
		'area-pressed/again': 'swiping/unlocked | guard-swipe-started',
		'area-pressed/on-scroller': 'awaiting-scroll-edge/other | ',
		'area-pressed/over-cross-axis': 'awaiting-axis/other | ',
		'area-pressed/sibling-area': 'swiping/unlocked/other | guard-swipe-started',
		'area-pressed/over-control': 'awaiting-clear-point/other | ',
		'area-moved': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/away-from-scroll-edge': 'awaiting-scroll-edge | ',
		'area-moved/edge-not-observed': 'awaiting-scroll-edge | ',
		'area-moved/sideways': 'left-to-browser | ',
		'area-moved/other-source': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/other-area': 'awaiting-axis/over-scroller | ',
		'area-moved-with-two-fingers': 'awaiting-axis/over-scroller | ',
		'area-moved/over-control': 'awaiting-clear-point | ',
		'area-moved/prevented': 'swiping/opened | guard-swipe-started open-drawer',
		'area-released': 'idle | ',
		'area-released/flick': 'idle | ',
		'area-released/other-source': 'idle | ',
		'area-released/other-area': 'awaiting-axis/over-scroller | ',
		'area-moved-unpressed': 'awaiting-axis/over-scroller | ',
		'area-moved-unpressed/short': 'awaiting-axis/over-scroller | ',
		'area-moved-unpressed/other-source': 'awaiting-axis/over-scroller | ',
		'area-moved-unpressed/other-area': 'awaiting-axis/over-scroller | ',
		'area-moved-other-button': 'idle | ',
		'area-moved-other-button/other-source': 'awaiting-axis/over-scroller | ',
		'area-moved-other-button/other-area': 'awaiting-axis/over-scroller | ',
		'area-cancelled': 'idle | ',
		'area-cancelled/flick': 'idle | ',
		'area-cancelled/other-source': 'idle | ',
		'area-cancelled/other-area': 'awaiting-axis/over-scroller | ',
		'area-disabled': 'idle | ',
		'area-disabled/other-area': 'awaiting-axis/over-scroller | ',
		'drawer-opened': 'idle | ',
		'area-popup-mounted': 'awaiting-axis/over-scroller | ',
	},
	'touch awaiting-scroll-edge': {
		'area-pressed': 'swiping/unlocked/other | guard-swipe-started',
		'area-pressed/again': 'swiping/unlocked | guard-swipe-started',
		'area-pressed/on-scroller': 'awaiting-scroll-edge/other | ',
		'area-pressed/over-cross-axis': 'awaiting-axis/other | ',
		'area-pressed/sibling-area': 'swiping/unlocked/other | guard-swipe-started',
		'area-pressed/over-control': 'awaiting-clear-point/other | ',
		'area-moved': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/away-from-scroll-edge': 'awaiting-scroll-edge | ',
		'area-moved/edge-not-observed': 'awaiting-scroll-edge | ',
		'area-moved/sideways': 'swiping/unlocked | guard-swipe-started',
		'area-moved/other-source': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/other-area': 'awaiting-scroll-edge | ',
		'area-moved-with-two-fingers': 'awaiting-scroll-edge | ',
		'area-moved/over-control': 'awaiting-clear-point | ',
		'area-moved/prevented': 'swiping/opened | guard-swipe-started open-drawer',
		'area-released': 'idle | ',
		'area-released/flick': 'idle | ',
		'area-released/other-source': 'idle | ',
		'area-released/other-area': 'awaiting-scroll-edge | ',
		'area-moved-unpressed': 'awaiting-scroll-edge | ',
		'area-moved-unpressed/short': 'awaiting-scroll-edge | ',
		'area-moved-unpressed/other-source': 'awaiting-scroll-edge | ',
		'area-moved-unpressed/other-area': 'awaiting-scroll-edge | ',
		'area-moved-other-button': 'idle | ',
		'area-moved-other-button/other-source': 'awaiting-scroll-edge | ',
		'area-moved-other-button/other-area': 'awaiting-scroll-edge | ',
		'area-cancelled': 'idle | ',
		'area-cancelled/flick': 'idle | ',
		'area-cancelled/other-source': 'idle | ',
		'area-cancelled/other-area': 'awaiting-scroll-edge | ',
		'area-disabled': 'idle | ',
		'area-disabled/other-area': 'awaiting-scroll-edge | ',
		'drawer-opened': 'idle | ',
		'area-popup-mounted': 'awaiting-scroll-edge | ',
	},
	'touch awaiting-clear-point': {
		'area-pressed': 'swiping/unlocked/other | guard-swipe-started',
		'area-pressed/again': 'swiping/unlocked | guard-swipe-started',
		'area-pressed/on-scroller': 'awaiting-scroll-edge/other | ',
		'area-pressed/over-cross-axis': 'awaiting-axis/other | ',
		'area-pressed/sibling-area': 'swiping/unlocked/other | guard-swipe-started',
		'area-pressed/over-control': 'awaiting-clear-point/other | ',
		'area-moved': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/away-from-scroll-edge': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/edge-not-observed': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/sideways': 'swiping/unlocked | guard-swipe-started',
		'area-moved/other-source': 'swiping/opened | guard-swipe-started open-drawer',
		'area-moved/other-area': 'awaiting-clear-point | ',
		'area-moved-with-two-fingers': 'awaiting-clear-point | ',
		'area-moved/over-control': 'awaiting-clear-point | ',
		'area-moved/prevented': 'swiping/opened | guard-swipe-started open-drawer',
		'area-released': 'idle | ',
		'area-released/flick': 'idle | ',
		'area-released/other-source': 'idle | ',
		'area-released/other-area': 'awaiting-clear-point | ',
		'area-moved-unpressed': 'idle | ',
		'area-moved-unpressed/short': 'idle | ',
		'area-moved-unpressed/other-source': 'awaiting-clear-point | ',
		'area-moved-unpressed/other-area': 'awaiting-clear-point | ',
		'area-moved-other-button': 'idle | ',
		'area-moved-other-button/other-source': 'awaiting-clear-point | ',
		'area-moved-other-button/other-area': 'awaiting-clear-point | ',
		'area-cancelled': 'idle | ',
		'area-cancelled/flick': 'idle | ',
		'area-cancelled/other-source': 'idle | ',
		'area-cancelled/other-area': 'awaiting-clear-point | ',
		'area-disabled': 'idle | ',
		'area-disabled/other-area': 'awaiting-clear-point | ',
		'drawer-opened': 'idle | ',
		'area-popup-mounted': 'awaiting-clear-point | ',
	},
	'pointer awaiting-clear-point': {
		'area-pressed': 'swiping/unlocked/other | guard-swipe-started capture-pointer',
		'area-pressed/again': 'swiping/unlocked | guard-swipe-started capture-pointer',
		'area-pressed/on-scroller': 'awaiting-scroll-edge/other | ',
		'area-pressed/over-cross-axis': 'awaiting-axis/other | ',
		'area-pressed/sibling-area': 'swiping/unlocked/other | guard-swipe-started capture-pointer',
		'area-pressed/over-control': 'awaiting-clear-point/other | ',
		'area-moved': 'swiping/unlocked | guard-swipe-started capture-pointer',
		'area-moved/away-from-scroll-edge': 'swiping/unlocked | guard-swipe-started capture-pointer',
		'area-moved/edge-not-observed': 'swiping/unlocked | guard-swipe-started capture-pointer',
		'area-moved/sideways': 'swiping/unlocked | guard-swipe-started capture-pointer',
		'area-moved/other-source': 'awaiting-clear-point | ',
		'area-moved/other-area': 'awaiting-clear-point | ',
		'area-moved-with-two-fingers': 'awaiting-clear-point | ',
		'area-moved/over-control': 'awaiting-clear-point | ',
		'area-moved/prevented': 'idle | ',
		'area-released': 'idle | ',
		'area-released/flick': 'idle | ',
		'area-released/other-source': 'awaiting-clear-point | ',
		'area-released/other-area': 'awaiting-clear-point | ',
		'area-moved-unpressed': 'idle | ',
		'area-moved-unpressed/short': 'idle | ',
		'area-moved-unpressed/other-source': 'awaiting-clear-point | ',
		'area-moved-unpressed/other-area': 'awaiting-clear-point | ',
		'area-moved-other-button': 'idle | ',
		'area-moved-other-button/other-source': 'awaiting-clear-point | ',
		'area-moved-other-button/other-area': 'awaiting-clear-point | ',
		'area-cancelled': 'idle | ',
		'area-cancelled/flick': 'idle | ',
		'area-cancelled/other-source': 'awaiting-clear-point | ',
		'area-cancelled/other-area': 'awaiting-clear-point | ',
		'area-disabled': 'idle | ',
		'area-disabled/other-area': 'awaiting-clear-point | ',
		'drawer-opened': 'idle | ',
		'area-popup-mounted': 'awaiting-clear-point | ',
	},
	'touch left-to-browser': {
		'area-pressed': 'swiping/unlocked/other | guard-swipe-started',
		'area-pressed/again': 'swiping/unlocked | guard-swipe-started',
		'area-pressed/on-scroller': 'awaiting-scroll-edge/other | ',
		'area-pressed/over-cross-axis': 'awaiting-axis/other | ',
		'area-pressed/sibling-area': 'swiping/unlocked/other | guard-swipe-started',
		'area-pressed/over-control': 'awaiting-clear-point/other | ',
		'area-moved': 'left-to-browser | ',
		'area-moved/away-from-scroll-edge': 'left-to-browser | ',
		'area-moved/edge-not-observed': 'left-to-browser | ',
		'area-moved/sideways': 'left-to-browser | ',
		'area-moved/other-source': 'left-to-browser | ',
		'area-moved/other-area': 'left-to-browser | ',
		'area-moved-with-two-fingers': 'left-to-browser | ',
		'area-moved/over-control': 'left-to-browser | ',
		'area-moved/prevented': 'left-to-browser | ',
		'area-released': 'idle | ',
		'area-released/flick': 'idle | ',
		'area-released/other-source': 'idle | ',
		'area-released/other-area': 'left-to-browser | ',
		'area-moved-unpressed': 'left-to-browser | ',
		'area-moved-unpressed/short': 'left-to-browser | ',
		'area-moved-unpressed/other-source': 'left-to-browser | ',
		'area-moved-unpressed/other-area': 'left-to-browser | ',
		'area-moved-other-button': 'idle | ',
		'area-moved-other-button/other-source': 'left-to-browser | ',
		'area-moved-other-button/other-area': 'left-to-browser | ',
		'area-cancelled': 'idle | ',
		'area-cancelled/flick': 'idle | ',
		'area-cancelled/other-source': 'idle | ',
		'area-cancelled/other-area': 'left-to-browser | ',
		'area-disabled': 'idle | ',
		'area-disabled/other-area': 'left-to-browser | ',
		'drawer-opened': 'idle | ',
		'area-popup-mounted': 'left-to-browser | ',
	},
	'touch swiping/unlocked': {
		'area-pressed': 'swiping/unlocked/other | ',
		'area-pressed/again': 'swiping/unlocked | ',
		'area-pressed/on-scroller': 'swiping/unlocked | ',
		'area-pressed/over-cross-axis': 'swiping/unlocked | ',
		'area-pressed/sibling-area': 'swiping/unlocked | ',
		'area-pressed/over-control': 'swiping/unlocked | ',
		'area-moved': 'swiping/opened | open-drawer',
		'area-moved/away-from-scroll-edge': 'swiping/opened | open-drawer',
		'area-moved/edge-not-observed': 'swiping/opened | open-drawer',
		'area-moved/sideways': 'swiping/unlocked | ',
		'area-moved/other-source': 'swiping/opened | open-drawer',
		'area-moved/other-area': 'swiping/unlocked | ',
		'area-moved-with-two-fingers': 'swiping/unlocked | ',
		'area-moved/over-control': 'swiping/opened | open-drawer',
		'area-moved/prevented': 'swiping/opened | open-drawer',
		'area-released': 'idle | guard-swipe-finished',
		'area-released/flick': 'idle | guard-swipe-finished',
		'area-released/other-source': 'idle | guard-swipe-finished',
		'area-released/other-area': 'swiping/unlocked | ',
		'area-moved-unpressed': 'idle | open-drawer guard-swipe-finished',
		'area-moved-unpressed/short': 'idle | open-drawer close-drawer guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/unlocked | ',
		'area-moved-unpressed/other-area': 'swiping/unlocked | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/unlocked | ',
		'area-moved-other-button/other-area': 'swiping/unlocked | ',
		'area-cancelled': 'idle | guard-swipe-finished',
		'area-cancelled/flick': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'idle | guard-swipe-finished',
		'area-cancelled/other-area': 'swiping/unlocked | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/unlocked | ',
		'drawer-opened': 'swiping/unlocked | ',
		'area-popup-mounted': 'swiping/unlocked | ',
	},
	'touch swiping/opened': {
		'area-pressed': 'swiping/unlocked/other | ',
		'area-pressed/again': 'swiping/unlocked | ',
		'area-pressed/on-scroller': 'swiping/opened | ',
		'area-pressed/over-cross-axis': 'swiping/opened | ',
		'area-pressed/sibling-area': 'swiping/opened | ',
		'area-pressed/over-control': 'swiping/opened | ',
		'area-moved': 'swiping/opened | ',
		'area-moved/away-from-scroll-edge': 'swiping/opened | ',
		'area-moved/edge-not-observed': 'swiping/opened | ',
		'area-moved/sideways': 'swiping/opened | ',
		'area-moved/other-source': 'swiping/opened | ',
		'area-moved/other-area': 'swiping/opened | ',
		'area-moved-with-two-fingers': 'swiping/opened | ',
		'area-moved/over-control': 'swiping/opened | ',
		'area-moved/prevented': 'swiping/opened | ',
		'area-released': 'idle | close-drawer guard-swipe-finished',
		'area-released/flick': 'idle | guard-swipe-finished',
		'area-released/other-source': 'idle | close-drawer guard-swipe-finished',
		'area-released/other-area': 'swiping/opened | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished',
		'area-moved-unpressed/short': 'idle | close-drawer guard-swipe-finished',
		'area-moved-unpressed/other-source': 'swiping/opened | ',
		'area-moved-unpressed/other-area': 'swiping/opened | ',
		'area-moved-other-button': 'idle | guard-swipe-finished',
		'area-moved-other-button/other-source': 'swiping/opened | ',
		'area-moved-other-button/other-area': 'swiping/opened | ',
		'area-cancelled': 'idle | close-drawer guard-swipe-finished',
		'area-cancelled/flick': 'idle | guard-swipe-finished',
		'area-cancelled/other-source': 'idle | close-drawer guard-swipe-finished',
		'area-cancelled/other-area': 'swiping/opened | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/opened | ',
		'drawer-opened': 'swiping/opened | ',
		'area-popup-mounted': 'swiping/opened/closed:60 | ',
	},
	'pointer swiping/unlocked': {
		'area-pressed': 'swiping/unlocked/other | capture-pointer',
		'area-pressed/again': 'swiping/unlocked | capture-pointer',
		'area-pressed/on-scroller': 'swiping/unlocked | ',
		'area-pressed/over-cross-axis': 'swiping/unlocked | ',
		'area-pressed/sibling-area': 'swiping/unlocked | ',
		'area-pressed/over-control': 'swiping/unlocked | ',
		'area-moved': 'swiping/opened | open-drawer',
		'area-moved/away-from-scroll-edge': 'swiping/opened | open-drawer',
		'area-moved/edge-not-observed': 'swiping/opened | open-drawer',
		'area-moved/sideways': 'swiping/unlocked | ',
		'area-moved/other-source': 'swiping/unlocked | ',
		'area-moved/other-area': 'swiping/unlocked | ',
		'area-moved-with-two-fingers': 'swiping/unlocked | ',
		'area-moved/over-control': 'swiping/opened | open-drawer',
		'area-moved/prevented': 'swiping/opened | open-drawer',
		'area-released': 'idle | guard-swipe-finished release-pointer',
		'area-released/flick': 'idle | guard-swipe-finished release-pointer',
		'area-released/other-source': 'swiping/unlocked | ',
		'area-released/other-area': 'swiping/unlocked | ',
		'area-moved-unpressed': 'idle | open-drawer guard-swipe-finished release-pointer',
		'area-moved-unpressed/short': 'idle | open-drawer close-drawer guard-swipe-finished release-pointer',
		'area-moved-unpressed/other-source': 'swiping/unlocked | ',
		'area-moved-unpressed/other-area': 'swiping/unlocked | ',
		'area-moved-other-button': 'idle | guard-swipe-finished release-pointer',
		'area-moved-other-button/other-source': 'swiping/unlocked | ',
		'area-moved-other-button/other-area': 'swiping/unlocked | ',
		'area-cancelled': 'idle | guard-swipe-finished release-pointer',
		'area-cancelled/flick': 'idle | guard-swipe-finished release-pointer',
		'area-cancelled/other-source': 'swiping/unlocked | ',
		'area-cancelled/other-area': 'swiping/unlocked | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/unlocked | ',
		'drawer-opened': 'swiping/unlocked | ',
		'area-popup-mounted': 'swiping/unlocked | ',
	},
	'pointer swiping/opened': {
		'area-pressed': 'swiping/unlocked/other | capture-pointer',
		'area-pressed/again': 'swiping/unlocked | capture-pointer',
		'area-pressed/on-scroller': 'swiping/opened | ',
		'area-pressed/over-cross-axis': 'swiping/opened | ',
		'area-pressed/sibling-area': 'swiping/opened | ',
		'area-pressed/over-control': 'swiping/opened | ',
		'area-moved': 'swiping/opened | ',
		'area-moved/away-from-scroll-edge': 'swiping/opened | ',
		'area-moved/edge-not-observed': 'swiping/opened | ',
		'area-moved/sideways': 'swiping/opened | ',
		'area-moved/other-source': 'swiping/opened | ',
		'area-moved/other-area': 'swiping/opened | ',
		'area-moved-with-two-fingers': 'swiping/opened | ',
		'area-moved/over-control': 'swiping/opened | ',
		'area-moved/prevented': 'swiping/opened | ',
		'area-released': 'idle | close-drawer guard-swipe-finished release-pointer',
		'area-released/flick': 'idle | guard-swipe-finished release-pointer',
		'area-released/other-source': 'swiping/opened | ',
		'area-released/other-area': 'swiping/opened | ',
		'area-moved-unpressed': 'idle | guard-swipe-finished release-pointer',
		'area-moved-unpressed/short': 'idle | close-drawer guard-swipe-finished release-pointer',
		'area-moved-unpressed/other-source': 'swiping/opened | ',
		'area-moved-unpressed/other-area': 'swiping/opened | ',
		'area-moved-other-button': 'idle | guard-swipe-finished release-pointer',
		'area-moved-other-button/other-source': 'swiping/opened | ',
		'area-moved-other-button/other-area': 'swiping/opened | ',
		'area-cancelled': 'idle | close-drawer guard-swipe-finished release-pointer',
		'area-cancelled/flick': 'idle | guard-swipe-finished release-pointer',
		'area-cancelled/other-source': 'swiping/opened | ',
		'area-cancelled/other-area': 'swiping/opened | ',
		'area-disabled': 'idle | guard-swipe-finished',
		'area-disabled/other-area': 'swiping/opened | ',
		'drawer-opened': 'swiping/opened | ',
		'area-popup-mounted': 'swiping/opened/closed:60 | ',
	},
};

function named(state: BrnDrawerSwipeAreaState): string {
	switch (state.kind) {
		case 'idle':
		case 'awaiting-scroll-edge':
		case 'awaiting-clear-point':
		case 'left-to-browser': {
			return state.kind;
		}
		case 'awaiting-axis': {
			return state.overScroller ? 'awaiting-axis/over-scroller' : 'awaiting-axis';
		}
		case 'swiping': {
			return `swiping/${state.phase}${state.closed.kind === 'resolved' ? `/closed:${state.closed.offset}` : ''}`;
		}
	}
}

function followsOther(state: BrnDrawerSwipeAreaState): boolean {
	return state.kind !== 'idle' && [otherMouse, otherFinger].includes(state.source);
}

function described(state: BrnDrawerSwipeAreaState): string {
	return followsOther(state) ? `${named(state)}/other` : named(state);
}

function commandsOf(
	state: BrnDrawerSwipeAreaState,
	event: BrnDrawerSwipeAreaEvent,
	context: BrnDrawerSwipeAreaContext,
) {
	const step = nextBrnDrawerSwipeArea(state, event, context);
	return `${described(step.state)} | ${step.commands.map((command) => command.type).join(' ')}`;
}

describe('BrnDrawer swipe area transition table', () => {
	const rowNames = Object.keys(table) as Row[];
	const columnNames = Object.keys(table.idle) as Column[];
	const pairs = rowNames.flatMap((row) => columnNames.map((column) => [row, column] as const));

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		const start = rows[row];
		expect(commandsOf(start.state, columnsFor(start)[column], start.context)).toBe(table[row][column]);
	});

	it('starts every row in the state it names, and lists every state kind and event type', () => {
		for (const row of rowNames) expect(row.replace(/^(touch|pointer) /, '')).toBe(described(rows[row].state));
		expect([...new Set(rowNames.map((row) => rows[row].state.kind))].sort()).toEqual([
			'awaiting-axis',
			'awaiting-clear-point',
			'awaiting-scroll-edge',
			'idle',
			'left-to-browser',
			'swiping',
		]);
		expect([...new Set(Object.values(columnsFor(rows.idle)).map((event) => event.type))].sort()).toEqual([
			'area-cancelled',
			'area-disabled',
			'area-moved',
			'area-moved-other-button',
			'area-moved-unpressed',
			'area-moved-with-two-fingers',
			'area-popup-mounted',
			'area-pressed',
			'area-released',
			'drawer-opened',
		]);
	});
});

describe('BrnDrawer swipe area decisions', () => {
	const press = pressed(mouse, NOT_OBSERVED);
	const far = moved(mouse, 10, 150, 16);
	const near = moved(mouse, 10, 280, 16);

	it.each<readonly [string, BrnDrawerSwipeAreaState, BrnDrawerSwipeAreaContext, string]>([
		['past the threshold', after([press, far]), opened, 'idle | guard-swipe-finished release-pointer'],
		['of a refused opening, short', after([press, near]), closed, 'idle | guard-swipe-finished release-pointer'],
		[
			'of a refused opening, past the threshold',
			after([press, far]),
			closed,
			'idle | open-drawer guard-swipe-finished release-pointer',
		],
		[
			'of a drawer that something else opened',
			after([near], opened, after([press])),
			opened,
			'idle | guard-swipe-finished release-pointer',
		],
	])('decides a release and a cancel %s', (_, state, context, outcome) => {
		for (const type of ['area-released', 'area-cancelled'] as const) {
			expect(commandsOf(state, { type, area: 'area', source: mouse, time: brnMs(500) }, context)).toBe(outcome);
		}
	});

	it('ignores a press while the drawer is already open', () => {
		expect(commandsOf(brnInitialDrawerSwipeArea(), press, opened)).toBe('idle | ');
	});

	it('keeps the velocity of a flick through a move of one pixel sideways', () => {
		const state = after([moved(mouse, 10, 260, 32), moved(mouse, 11, 260, 33)], opened, after([press, near]));
		expect(commandsOf(state, { type: 'area-released', area: 'area', source: mouse, time: brnMs(34) }, opened)).toBe(
			'idle | guard-swipe-finished release-pointer',
		);
	});

	it.each([
		[5, 'awaiting-axis | '],
		[6, 'left-to-browser | '],
	])('gives a touch over a cross-axis target away at 6px: %ipx', (x, outcome) => {
		const start = after([pressed(finger, OVER_CROSS_AXIS)]);
		expect(commandsOf(start, moved(finger, 10 + x, 300, 16), closed)).toBe(outcome);
	});

	it('gives such a touch away only when the cross axis leads by more than 2px', () => {
		const start = after([pressed(finger, OVER_CROSS_AXIS)]);
		expect(commandsOf(start, moved(finger, 17, 295, 16), closed)).toBe('awaiting-axis | ');
		expect(commandsOf(start, moved(finger, 18, 295, 16), closed)).toBe('left-to-browser | ');
	});

	it('opens a touch over both a scroller and a cross-axis target once its axis is known and the edge is reached', () => {
		const inside = moved(finger, 10, 280, 16, { kind: 'observed', atScrollEdge: false });
		const midway = after([pressed(finger, OVER_BOTH), inside]);
		expect(midway.kind).toBe('awaiting-scroll-edge');
		expect(commandsOf(midway, moved(finger, 10, 270, 32), closed)).toBe(
			'swiping/opened | guard-swipe-started open-drawer',
		);
	});

	it('restarts at another finger from where it went down, and does not close what the first one opened', () => {
		const first = after([pressed(finger, PLAIN), moved(finger, 10, 260, 16)]);
		const mounted = after([columnsFor(rows.idle)['area-popup-mounted']], opened, first);
		const second = after([pressed(otherFinger, PLAIN)], opened, mounted);
		expect(second).toMatchObject({
			kind: 'swiping',
			phase: 'unlocked',
			shown: { kind: 'kept', offset: { x: 0, y: -40 } },
			offset: { x: 0, y: 0 },
			closed: { kind: 'resolved', offset: 60 },
		});
		expect(commandsOf(second, { type: 'area-released', area: 'area', source: finger, time: brnMs(500) }, opened)).toBe(
			'idle | guard-swipe-finished',
		);
	});

	it.each([ON_SCROLLER, OVER_CROSS_AXIS])(
		'goes on with the running swipe when another finger would have to wait',
		(reading) => {
			const running = after([pressed(finger, PLAIN), moved(finger, 10, 260, 16)]);
			const state = after([pressed(otherFinger, reading)], opened, running);
			expect(state).toBe(running);
			expect(
				commandsOf(state, { type: 'area-released', area: 'area', source: otherFinger, time: brnMs(500) }, opened),
			).toBe('idle | close-drawer guard-swipe-finished');
		},
	);

	it('judges the scroll edge from the last move, not from the press', () => {
		const inside = moved(finger, 10, 150, 16, { kind: 'observed', atScrollEdge: false });
		const back = after([pressed(finger, ON_SCROLLER), inside]);
		expect(commandsOf(back, moved(finger, 10, 250, 32), closed)).toBe('awaiting-scroll-edge | ');
	});

	it('keeps the drawer open by velocity alone, even behind the press', () => {
		const state = after([moved(mouse, 10, 398, 100), moved(mouse, 10, 340, 110)], opened, after([press, near]));
		expect(commandsOf(state, { type: 'area-released', area: 'area', source: mouse, time: brnMs(111) }, opened)).toBe(
			'idle | guard-swipe-finished release-pointer',
		);
	});

	it('keeps the travel since the press for a touch that leaves a control, and not for a mouse', () => {
		const from = (source: BrnDrawerSwipeSource) =>
			after([pressed(source, PLAIN, 'area', true), movedOverControl(source, 10, 290, 16), moved(source, 10, 250, 32)]);
		expect(from(finger)).toMatchObject({ phase: 'opened', origin: { x: 10, y: 300 }, startTime: 0 });
		expect(from(mouse)).toMatchObject({ phase: 'unlocked', origin: { x: 10, y: 250 }, startTime: 32 });
	});

	it('waits for a point beside a control once the scroll edge has let the touch go', () => {
		const state = after([pressed(finger, ON_SCROLLER), movedOverControl(finger, 10, 290, 16)]);
		const inside = moved(finger, 10, 295, 32, { kind: 'observed', atScrollEdge: false });
		expect(commandsOf(state, inside, closed)).toBe('swiping/opened | guard-swipe-started open-drawer');
	});

	it('does not let a wait survive a drawer that opened and closed again', () => {
		for (const wait of [
			pressed(finger, OVER_CROSS_AXIS),
			pressed(finger, ON_SCROLLER),
			pressed(mouse, PLAIN, 'area', true),
		]) {
			expect(after([{ type: 'drawer-opened' }], opened, after([wait]))).toEqual({ kind: 'idle' });
		}
	});

	it('judges the scroll edge after a move with two fingers from where that move ended', () => {
		const together: BrnDrawerSwipeAreaEvent = {
			type: 'area-moved-with-two-fingers',
			area: 'area',
			source: finger,
			pointer: at(10, 250, 16),
		};
		const between = moved(finger, 10, 297, 24, { kind: 'observed', atScrollEdge: false });
		for (const scroller of [ON_SCROLLER, OVER_BOTH]) {
			const start = after([pressed(finger, scroller), together]);
			expect(commandsOf(start, moved(finger, 10, 260, 32), closed)).toBe('awaiting-scroll-edge | ');
			expect(commandsOf(start, moved(finger, 10, 240, 32), closed)).toBe(
				'swiping/opened | guard-swipe-started open-drawer',
			);
		}
		const back = after([pressed(finger, OVER_BOTH), together, between]);
		expect(commandsOf(back, moved(finger, 10, 290, 32), closed)).toBe(
			'swiping/opened | guard-swipe-started open-drawer',
		);
	});

	it('restarts a mouse swipe at a new press, whose release was lost', () => {
		const lost = after([pressed(mouse, NOT_OBSERVED), moved(mouse, 10, 250, 16)]);
		const again = after([{ ...press, pointer: at(10, 200, 500) }], opened, lost);
		expect(again).toMatchObject({ phase: 'unlocked', origin: { x: 10, y: 200 }, startTime: 500 });
	});
});
