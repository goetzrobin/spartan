import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import type {
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerLayout,
	BrnDrawerState,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

const layout: BrnDrawerLayout = {
	popupHeight: brnPx(300),
	popupWidth: brnPx(200),
	viewportHeight: brnPx(400),
	rootFontSize: brnPx(16),
};

const context: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };
const finger: BrnDrawerSwipeSource = { kind: 'touch', touchId: 1 };
const otherFinger: BrnDrawerSwipeSource = { kind: 'touch', touchId: 2 };

function pointer(y: number, time: number) {
	return { clientX: brnPx(0), clientY: brnPx(y), time: brnMs(time) };
}

function after(events: readonly BrnDrawerEvent[]): BrnDrawerState {
	const initial = brnInitialDrawerState({ kind: 'unset' }, context);
	return [{ type: 'measured', layout } as const, ...events].reduce<BrnDrawerState>(
		(state, event) => nextBrnDrawerState(state, event, context).state,
		initial,
	);
}

type Row = 'pressed-by-mouse' | 'pressed-by-finger' | 'drifting-by-finger' | 'swiping-by-finger';

const rows: Record<Row, () => BrnDrawerState> = {
	'pressed-by-mouse': () =>
		after([{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) }]),
	'pressed-by-finger': () =>
		after([{ type: 'swipe-pressed', baseline: 'first-move', source: finger, pointer: pointer(0, 10) }]),
	'drifting-by-finger': () =>
		after([
			{ type: 'swipe-pressed', baseline: 'first-move', source: finger, pointer: pointer(0, 10) },
			{ type: 'swipe-moved', source: finger, pointer: pointer(0, 10) },
		]),
	'swiping-by-finger': () =>
		after([
			{ type: 'swipe-pressed', baseline: 'first-move', source: finger, pointer: pointer(0, 10) },
			{ type: 'swipe-moved', source: finger, pointer: pointer(0, 10) },
			{ type: 'swipe-moved', source: finger, pointer: pointer(20, 30) },
		]),
};

type Column =
	| 'moved/mouse'
	| 'moved/finger'
	| 'moved/other-finger'
	| 'released/mouse'
	| 'released/finger'
	| 'pointer-cancelled/mouse'
	| 'moved-unpressed/mouse'
	| 'cancelled/mouse'
	| 'cancelled/finger'
	| 'cancelled/other-finger';

const columns: Record<Column, BrnDrawerEvent> = {
	'moved/mouse': { type: 'swipe-moved', source: mouse, pointer: pointer(30, 50) },
	'moved/finger': { type: 'swipe-moved', source: finger, pointer: pointer(30, 50) },
	'moved/other-finger': { type: 'swipe-moved', source: otherFinger, pointer: pointer(30, 50) },
	'released/mouse': { type: 'swipe-released', source: mouse, time: brnMs(2000) },
	'released/finger': { type: 'swipe-released', source: finger, time: brnMs(2000) },
	'pointer-cancelled/mouse': { type: 'swipe-pointer-cancelled', source: mouse, time: brnMs(2000) },
	'moved-unpressed/mouse': { type: 'swipe-moved-unpressed', source: mouse, pointer: pointer(30, 50) },
	'cancelled/mouse': { type: 'swipe-cancelled', source: mouse },
	'cancelled/finger': { type: 'swipe-cancelled', source: finger },
	'cancelled/other-finger': { type: 'swipe-cancelled', source: otherFinger },
};

const table: Record<Row, Record<Column, string>> = {
	'pressed-by-mouse': {
		'moved/mouse': 'drifting | ',
		'moved/finger': 'pressed | ',
		'moved/other-finger': 'pressed | ',
		'released/mouse': 'resting | release-pointer',
		'pointer-cancelled/mouse': 'resting | release-pointer',
		'moved-unpressed/mouse': 'resting | release-pointer',
		'released/finger': 'pressed | ',
		'cancelled/mouse': 'resting | release-pointer',
		'cancelled/finger': 'pressed | ',
		'cancelled/other-finger': 'pressed | ',
	},
	'pressed-by-finger': {
		'moved/mouse': 'pressed | ',
		'moved/finger': 'drifting | ',
		'moved/other-finger': 'pressed | ',
		'released/mouse': 'pressed | ',
		'pointer-cancelled/mouse': 'pressed | ',
		'moved-unpressed/mouse': 'pressed | ',
		'released/finger': 'resting | ',
		'cancelled/mouse': 'pressed | ',
		'cancelled/finger': 'resting | ',
		'cancelled/other-finger': 'pressed | ',
	},
	'drifting-by-finger': {
		'moved/mouse': 'drifting | ',
		'moved/finger': 'swiping | ',
		'moved/other-finger': 'drifting | ',
		'released/mouse': 'drifting | ',
		'pointer-cancelled/mouse': 'drifting | ',
		'moved-unpressed/mouse': 'drifting | ',
		'released/finger': 'resting | ',
		'cancelled/mouse': 'drifting | ',
		'cancelled/finger': 'resting | ',
		'cancelled/other-finger': 'drifting | ',
	},
	'swiping-by-finger': {
		'moved/mouse': 'swiping | ',
		'moved/finger': 'swiping | ',
		'moved/other-finger': 'swiping | ',
		'released/mouse': 'swiping | ',
		'pointer-cancelled/mouse': 'swiping | ',
		'moved-unpressed/mouse': 'swiping | ',
		'released/finger': 'resting | ',
		'cancelled/mouse': 'swiping | ',
		'cancelled/finger': 'resting | ',
		'cancelled/other-finger': 'swiping | ',
	},
};

function outcome(row: Row, column: Column): string {
	const step = nextBrnDrawerState(rows[row](), columns[column], context);
	return `${step.state.kind} | ${step.commands.map((command) => command.type).join(' ')}`;
}

describe('BrnDrawer swipe source', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		expect(outcome(row, column)).toBe(table[row][column]);
	});

	it('captures the pointer of a mouse press and nothing for a finger', () => {
		const initial = after([]);
		const byMouse = nextBrnDrawerState(
			initial,
			{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
			context,
		);
		const byFinger = nextBrnDrawerState(
			initial,
			{ type: 'swipe-pressed', baseline: 'first-move', source: finger, pointer: pointer(0, 10) },
			context,
		);
		expect(byMouse.commands).toEqual([{ type: 'capture-pointer', pointerId: 1 }]);
		expect(byFinger.commands).toEqual([]);
	});

	it('keeps the source of the press in the swipe state', () => {
		const state = rows['swiping-by-finger']();
		expect(state.kind === 'swiping' ? state.source : null).toEqual(finger);
	});
});
