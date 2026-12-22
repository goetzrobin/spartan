import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerMeasuredHeight, brnDrawerPopupHeight, brnDrawerSwipingWithProgress } from './brn-drawer-derived';
import type { BrnDrawerContext, BrnDrawerEvent, BrnDrawerHeightMode, BrnDrawerState } from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

const context: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

function measured(popupHeight: number): BrnDrawerEvent {
	return {
		type: 'measured',
		layout: {
			popupHeight: brnPx(popupHeight),
			popupWidth: brnPx(200),
			viewportHeight: brnPx(400),
			rootFontSize: brnPx(16),
		},
	};
}

const present: BrnDrawerEvent = { type: 'nested-drawer-present' };
const absent: BrnDrawerEvent = { type: 'nested-drawer-absent' };

function after(events: readonly BrnDrawerEvent[]): BrnDrawerState {
	return events.reduce<BrnDrawerState>(
		(state, event) => nextBrnDrawerState(state, event, context).state,
		brnInitialDrawerState({ kind: 'unset' }, context),
	);
}

function heightOf(state: BrnDrawerState): BrnDrawerHeightMode['kind'] | 'destroyed' {
	return state.kind === 'destroyed' ? 'destroyed' : state.height.kind;
}

type Row = 'measured' | 'pin-pending' | 'pinned';
type Column = 'measured/150' | 'measured/0' | 'nested-drawer-present' | 'nested-drawer-absent' | 'hidden';

const rows: Record<Row, readonly BrnDrawerEvent[]> = {
	measured: [measured(100)],
	'pin-pending': [present],
	pinned: [measured(100), present],
};

const columns: Record<Column, BrnDrawerEvent> = {
	'measured/150': measured(150),
	'measured/0': measured(0),
	'nested-drawer-present': present,
	'nested-drawer-absent': absent,
	hidden: { type: 'hidden' },
};

const table: Record<Row, Record<Column, string>> = {
	measured: {
		'measured/150': 'measured 150',
		'measured/0': 'measured 0',
		'nested-drawer-present': 'pinned 100',
		'nested-drawer-absent': 'measured 100',
		hidden: 'measured 100',
	},
	'pin-pending': {
		'measured/150': 'pinned 150',
		'measured/0': 'pin-pending 0',
		'nested-drawer-present': 'pin-pending 0',
		'nested-drawer-absent': 'measured 0',
		hidden: 'pin-pending 0',
	},
	pinned: {
		'measured/150': 'pinned 100',
		'measured/0': 'pinned 100',
		'nested-drawer-present': 'pinned 100',
		'nested-drawer-absent': 'measured 100',
		hidden: 'pinned 100',
	},
};

describe('BrnDrawer height transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		const state = after([...rows[row], columns[column]]);
		expect(`${heightOf(state)} ${brnDrawerPopupHeight(state)}`).toBe(table[row][column]);
	});

	it('lists every height mode as a row', () => {
		expect((Object.keys(rows) as Row[]).map((row) => heightOf(after(rows[row])))).toEqual([
			'measured',
			'pin-pending',
			'pinned',
		]);
	});
});

describe('BrnDrawer measured height', () => {
	it('keeps the last measured popup height while a nested drawer is present', () => {
		expect(brnDrawerPopupHeight(after([measured(100), present, measured(150)]))).toBe(100);
	});

	it('takes a new popup height when no nested drawer is present', () => {
		expect(brnDrawerPopupHeight(after([measured(100), measured(150)]))).toBe(150);
	});

	it('takes the first popup height even while a nested drawer is present', () => {
		expect(brnDrawerPopupHeight(after([measured(0), present, measured(150)]))).toBe(150);
	});

	it('follows measurements again once the nested drawers are gone', () => {
		expect(brnDrawerPopupHeight(after([measured(100), present, absent, measured(150)]))).toBe(150);
	});

	it('publishes the measured height only while the height is pinned or the popup is ending', () => {
		expect(brnDrawerMeasuredHeight(after([measured(100), present]), false)).toBe(100);
		expect(brnDrawerMeasuredHeight(after([measured(100)]), true)).toBe(100);
		expect(brnDrawerMeasuredHeight(after([measured(100)]), false)).toBeNull();
		expect(brnDrawerMeasuredHeight(after([measured(100), present, absent]), false)).toBeNull();
		expect(brnDrawerMeasuredHeight(after([present]), true)).toBeNull();
		expect(brnDrawerMeasuredHeight(after([measured(100), { type: 'destroyed' }]), true)).toBeNull();
	});
});

describe('BrnDrawer swiping with progress', () => {
	const source = { kind: 'pointer', pointerId: 1 } as const;
	const at = (y: number, time: number) => ({ clientX: brnPx(0), clientY: brnPx(y), time: brnMs(time) });
	const pressed: BrnDrawerEvent = { type: 'swipe-pressed', baseline: 'first-move', source, pointer: at(0, 10) };
	const first: BrnDrawerEvent = { type: 'swipe-moved', source, pointer: at(0, 10) };

	it('is true only while a swipe moves the popup toward dismissal', () => {
		expect(brnDrawerSwipingWithProgress(after([measured(100)]), context)).toBe(false);
		expect(brnDrawerSwipingWithProgress(after([measured(100), pressed]), context)).toBe(false);
		const down: BrnDrawerEvent = { type: 'swipe-moved', source, pointer: at(30, 20) };
		expect(brnDrawerSwipingWithProgress(after([measured(100), pressed, first, down]), context)).toBe(true);
		const barely: BrnDrawerEvent = { type: 'swipe-moved', source, pointer: at(9, 20) };
		expect(brnDrawerSwipingWithProgress(after([measured(100), pressed, first, barely]), context)).toBe(false);
		const up: BrnDrawerEvent = { type: 'swipe-moved', source, pointer: at(-30, 20) };
		expect(brnDrawerSwipingWithProgress(after([measured(100), pressed, first, up]), context)).toBe(false);
	});
});
