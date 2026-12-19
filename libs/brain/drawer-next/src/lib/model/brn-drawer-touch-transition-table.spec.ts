import { brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import {
	type BrnDrawerTouchContext,
	type BrnDrawerTouchEvent,
	type BrnDrawerTouchMove,
	type BrnDrawerTouchState,
	type BrnDrawerTouchStep,
	brnInitialDrawerTouchState,
	nextBrnDrawerTouchState,
} from './brn-drawer-touch';

const down: BrnDrawerTouchContext = { swipeDirection: 'down', nestedOpen: false };

function point(x: number, y: number) {
	return { x: brnPx(x), y: brnPx(y) };
}

function move(x: number, y: number, facts: Partial<BrnDrawerTouchMove> = {}): BrnDrawerTouchEvent {
	return {
		type: 'touch-moved',
		point: point(x, y),
		fingers: 1,
		cancelable: true,
		selectsText: false,
		scroller: { kind: 'overflowing', atSwipeEdge: true },
		...facts,
	};
}

function started(scroller: boolean, crossAxisTarget: boolean): BrnDrawerTouchEvent {
	return {
		type: 'touch-started',
		point: point(100, 100),
		target: { kind: 'tracked', pressesPopup: true, scroller, crossAxisTarget },
	};
}

function after(events: readonly BrnDrawerTouchEvent[]): BrnDrawerTouchState {
	return events.reduce(
		(state, event) => nextBrnDrawerTouchState(state, event, down).state,
		brnInitialDrawerTouchState(),
	);
}

const opened: BrnDrawerTouchEvent = { type: 'drawer-opened' };

const rows = {
	unlistened: () => after([]),
	idle: () => after([opened]),
	'pending-slop/no-scroller': () => after([opened, started(false, true)]),
	'pending-slop/scroller-in-control': () => after([opened, started(true, true)]),
	'on-drawer-axis/no-scroller': () => after([opened, started(false, false)]),
	'on-drawer-axis/scroller-in-control': () => after([opened, started(true, false)]),
	'on-drawer-axis/scroller-yielded': () => after([opened, started(true, false), move(100, 110)]),
	'yielded-to-scroll': () => after([opened, started(false, true), move(130, 101)]),
} satisfies Record<string, () => BrnDrawerTouchState>;

type Row = keyof typeof rows;

const columns = {
	'drawer-opened': opened,
	'drawer-closed': { type: 'drawer-closed' },
	destroyed: { type: 'destroyed' },
	'touch-started/outside-popup': {
		type: 'touch-started',
		point: point(100, 100),
		target: { kind: 'tracked', pressesPopup: false, scroller: false, crossAxisTarget: false },
	},
	'touch-started/ignored': { type: 'touch-started', point: point(100, 100), target: { kind: 'ignored' } },
	'touch-started/plain': started(false, false),
	'touch-started/scroller': started(true, false),
	'touch-started/cross-axis-target': started(false, true),
	'touch-moved/toward-dismiss-at-edge': move(100, 120),
	'touch-moved/toward-dismiss-away-from-edge': move(100, 120, {
		scroller: { kind: 'overflowing', atSwipeEdge: false },
	}),
	'touch-moved/backward': move(100, 80),
	'touch-moved/cross-axis': move(130, 101),
	'touch-moved/sub-slop': move(102, 103),
	'touch-moved/stationary': move(100, 100),
	'touch-moved/non-cancelable': move(100, 120, { cancelable: false }),
	'touch-moved/two-fingers': move(100, 120, { fingers: 2 }),
	'touch-moved/selects-text': move(100, 120, { selectsText: true }),
	'touch-moved/not-overflowing': move(100, 120, { scroller: { kind: 'not-overflowing' } }),
	'touch-ended': { type: 'touch-ended' },
} satisfies Record<string, BrnDrawerTouchEvent>;

type Column = keyof typeof columns;

function describeState(state: BrnDrawerTouchState): string {
	return state.kind === 'pending-slop' || state.kind === 'on-drawer-axis'
		? `${state.kind}/${state.scroll}`
		: state.kind;
}

function describeStep(step: BrnDrawerTouchStep): string {
	const result =
		step.result.kind === 'block' || step.result.kind === 'drive'
			? `${step.result.kind}${step.result.prevent ? '+prevent' : ''}`
			: step.result.kind;
	return `${describeState(step.state)} | ${step.commands.map((command) => command.type).join(' ')} | ${result}`;
}

function outcome(row: Row, column: Column): string {
	return describeStep(nextBrnDrawerTouchState(rows[row](), columns[column], down));
}

const table: Record<Row, Record<Column, string>> = {
	unlistened: {
		'drawer-opened': 'idle | listen-touch-moves | none',
		'drawer-closed': 'unlistened |  | none',
		destroyed: 'unlistened |  | none',
		'touch-started/outside-popup': 'unlistened |  | none',
		'touch-started/ignored': 'unlistened |  | none',
		'touch-started/plain': 'unlistened |  | none',
		'touch-started/scroller': 'unlistened |  | none',
		'touch-started/cross-axis-target': 'unlistened |  | none',
		'touch-moved/toward-dismiss-at-edge': 'unlistened |  | none',
		'touch-moved/toward-dismiss-away-from-edge': 'unlistened |  | none',
		'touch-moved/backward': 'unlistened |  | none',
		'touch-moved/cross-axis': 'unlistened |  | none',
		'touch-moved/sub-slop': 'unlistened |  | none',
		'touch-moved/stationary': 'unlistened |  | none',
		'touch-moved/non-cancelable': 'unlistened |  | none',
		'touch-moved/two-fingers': 'unlistened |  | none',
		'touch-moved/selects-text': 'unlistened |  | none',
		'touch-moved/not-overflowing': 'unlistened |  | none',
		'touch-ended': 'unlistened |  | cancel',
	},
	idle: {
		'drawer-opened': 'idle |  | none',
		'drawer-closed': 'unlistened | unlisten-touch-moves | none',
		destroyed: 'unlistened | unlisten-touch-moves | none',
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller |  | press',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | press',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | press',
		'touch-moved/toward-dismiss-at-edge': 'idle |  | leave',
		'touch-moved/toward-dismiss-away-from-edge': 'idle |  | leave',
		'touch-moved/backward': 'idle |  | leave',
		'touch-moved/cross-axis': 'idle |  | leave',
		'touch-moved/sub-slop': 'idle |  | leave',
		'touch-moved/stationary': 'idle |  | leave',
		'touch-moved/non-cancelable': 'idle |  | leave',
		'touch-moved/two-fingers': 'idle |  | leave',
		'touch-moved/selects-text': 'idle |  | leave',
		'touch-moved/not-overflowing': 'idle |  | leave',
		'touch-ended': 'idle |  | cancel',
	},
	'pending-slop/no-scroller': {
		'drawer-opened': 'pending-slop/no-scroller |  | none',
		'drawer-closed': 'unlistened | unlisten-touch-moves | none',
		destroyed: 'unlistened | unlisten-touch-moves | none',
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller |  | press',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | press',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | press',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-moved/backward': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-moved/cross-axis': 'yielded-to-scroll |  | leave',
		'touch-moved/sub-slop': 'pending-slop/no-scroller |  | leave',
		'touch-moved/stationary': 'pending-slop/no-scroller |  | leave',
		'touch-moved/non-cancelable': 'yielded-to-scroll |  | leave',
		'touch-moved/two-fingers': 'pending-slop/no-scroller |  | leave',
		'touch-moved/selects-text': 'pending-slop/no-scroller |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-ended': 'idle |  | cancel',
	},
	'pending-slop/scroller-in-control': {
		'drawer-opened': 'pending-slop/scroller-in-control |  | none',
		'drawer-closed': 'unlistened | unlisten-touch-moves | none',
		destroyed: 'unlistened | unlisten-touch-moves | none',
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller |  | press',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | press',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | press',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/scroller-yielded |  | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/backward': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/cross-axis': 'yielded-to-scroll |  | leave',
		'touch-moved/sub-slop': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/stationary': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/non-cancelable': 'yielded-to-scroll |  | leave',
		'touch-moved/two-fingers': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/selects-text': 'pending-slop/scroller-in-control |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/scroller-in-control |  | block+prevent',
		'touch-ended': 'idle |  | cancel',
	},
	'on-drawer-axis/no-scroller': {
		'drawer-opened': 'on-drawer-axis/no-scroller |  | none',
		'drawer-closed': 'unlistened | unlisten-touch-moves | none',
		destroyed: 'unlistened | unlisten-touch-moves | none',
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller |  | press',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | press',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | press',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-moved/backward': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-moved/cross-axis': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-moved/sub-slop': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-moved/stationary': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-moved/non-cancelable': 'on-drawer-axis/no-scroller |  | drive',
		'touch-moved/two-fingers': 'on-drawer-axis/no-scroller |  | leave',
		'touch-moved/selects-text': 'on-drawer-axis/no-scroller |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/no-scroller |  | drive+prevent',
		'touch-ended': 'idle |  | release',
	},
	'on-drawer-axis/scroller-in-control': {
		'drawer-opened': 'on-drawer-axis/scroller-in-control |  | none',
		'drawer-closed': 'unlistened | unlisten-touch-moves | none',
		destroyed: 'unlistened | unlisten-touch-moves | none',
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller |  | press',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | press',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | press',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/scroller-yielded |  | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/backward': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/cross-axis': 'on-drawer-axis/scroller-yielded |  | drive+prevent',
		'touch-moved/sub-slop': 'on-drawer-axis/scroller-yielded |  | drive+prevent',
		'touch-moved/stationary': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/non-cancelable': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/two-fingers': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/selects-text': 'on-drawer-axis/scroller-in-control |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/scroller-in-control |  | block+prevent',
		'touch-ended': 'idle |  | cancel',
	},
	'on-drawer-axis/scroller-yielded': {
		'drawer-opened': 'on-drawer-axis/scroller-yielded |  | none',
		'drawer-closed': 'unlistened | unlisten-touch-moves | none',
		destroyed: 'unlistened | unlisten-touch-moves | none',
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller |  | press',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | press',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | press',
		'touch-moved/toward-dismiss-at-edge': 'on-drawer-axis/scroller-yielded |  | drive+prevent',
		'touch-moved/toward-dismiss-away-from-edge': 'on-drawer-axis/scroller-yielded |  | drive+prevent',
		'touch-moved/backward': 'on-drawer-axis/scroller-yielded |  | drive+prevent',
		'touch-moved/cross-axis': 'on-drawer-axis/scroller-yielded |  | drive+prevent',
		'touch-moved/sub-slop': 'on-drawer-axis/scroller-yielded |  | drive+prevent',
		'touch-moved/stationary': 'on-drawer-axis/scroller-yielded |  | drive+prevent',
		'touch-moved/non-cancelable': 'on-drawer-axis/scroller-yielded |  | drive',
		'touch-moved/two-fingers': 'on-drawer-axis/scroller-yielded |  | leave',
		'touch-moved/selects-text': 'on-drawer-axis/scroller-yielded |  | leave',
		'touch-moved/not-overflowing': 'on-drawer-axis/scroller-yielded |  | block+prevent',
		'touch-ended': 'idle |  | release',
	},
	'yielded-to-scroll': {
		'drawer-opened': 'yielded-to-scroll |  | none',
		'drawer-closed': 'unlistened | unlisten-touch-moves | none',
		destroyed: 'unlistened | unlisten-touch-moves | none',
		'touch-started/outside-popup': 'idle |  | none',
		'touch-started/ignored': 'idle |  | none',
		'touch-started/plain': 'on-drawer-axis/no-scroller |  | press',
		'touch-started/scroller': 'on-drawer-axis/scroller-in-control |  | press',
		'touch-started/cross-axis-target': 'pending-slop/no-scroller |  | press',
		'touch-moved/toward-dismiss-at-edge': 'yielded-to-scroll |  | leave',
		'touch-moved/toward-dismiss-away-from-edge': 'yielded-to-scroll |  | leave',
		'touch-moved/backward': 'yielded-to-scroll |  | leave',
		'touch-moved/cross-axis': 'yielded-to-scroll |  | leave',
		'touch-moved/sub-slop': 'yielded-to-scroll |  | leave',
		'touch-moved/stationary': 'yielded-to-scroll |  | leave',
		'touch-moved/non-cancelable': 'yielded-to-scroll |  | leave',
		'touch-moved/two-fingers': 'yielded-to-scroll |  | leave',
		'touch-moved/selects-text': 'yielded-to-scroll |  | leave',
		'touch-moved/not-overflowing': 'yielded-to-scroll |  | leave',
		'touch-ended': 'idle |  | cancel',
	},
};

describe('BrnDrawer touch arbitration transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		expect(outcome(row, column)).toBe(table[row][column]);
	});

	it('lists every event type as a column', () => {
		const types = new Set(Object.values(columns).map((event) => event.type));
		expect([...types].sort()).toEqual(
			['destroyed', 'drawer-closed', 'drawer-opened', 'touch-ended', 'touch-moved', 'touch-started'].sort(),
		);
	});

	it('lists every state kind as a row', () => {
		const kinds = new Set((Object.keys(rows) as Row[]).map((row) => rows[row]().kind));
		expect([...kinds].sort()).toEqual(['idle', 'on-drawer-axis', 'pending-slop', 'unlistened', 'yielded-to-scroll']);
	});
});
