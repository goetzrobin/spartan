import { brnMs, brnPx } from '@spartan-ng/brain/core';
import { describe, expect, it } from 'vitest';
import { brnDrawerSelectedSnapPoint } from './brn-drawer-derived';
import type { BrnDrawerContext, BrnDrawerLayout } from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import {
	type BrnDrawerProgramEvent,
	type BrnDrawerProgramState,
	brnInitialDrawerProgramState,
	nextBrnDrawerProgramState,
} from './brn-drawer-program';

const layout: BrnDrawerLayout = {
	popupHeight: brnPx(400),
	popupWidth: brnPx(200),
	viewportHeight: brnPx(400),
	rootFontSize: brnPx(16),
};

const context: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [0.5, 1],
	defaultSnapPoint: 1,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

function pointer(y: number, time: number) {
	return { pointerId: 1, clientX: brnPx(0), clientY: brnPx(y), time: brnMs(time) };
}

function after(events: readonly BrnDrawerProgramEvent[]): BrnDrawerProgramState {
	const initial = brnInitialDrawerProgramState(brnInitialDrawerState({ kind: 'unset' }, context));
	return [{ type: 'measured', layout } as const, ...events].reduce<BrnDrawerProgramState>(
		(state, event) => nextBrnDrawerProgramState(state, event, context).state,
		initial,
	);
}

function selected(state: BrnDrawerProgramState): unknown {
	return state.drawer.kind === 'destroyed' ? 'destroyed' : brnDrawerSelectedSnapPoint(state.drawer.snap, context);
}

type Row = 'settled' | 'asking';

const rows: Record<Row, BrnDrawerProgramState> = {
	settled: after([]),
	asking: after([{ type: 'snap-point-requested', value: 0.5 }]),
};

type Column =
	| 'measured'
	| 'snap-point-input'
	| 'snap-points-input'
	| 'snap-point-requested'
	| 'swipe-pressed'
	| 'swipe-moved'
	| 'swipe-released'
	| 'swipe-cancelled'
	| 'swipe-close-answered'
	| 'closed'
	| 'opened'
	| 'hidden'
	| 'destroyed'
	| 'snap-change-cancelled'
	| 'snap-change-cancelled/stale'
	| 'snap-change-answered'
	| 'snap-change-answered/stale';

const columns: Record<Column, BrnDrawerProgramEvent> = {
	measured: { type: 'measured', layout },
	'snap-point-input': { type: 'snap-point-input', input: { kind: 'set', value: 1 } },
	'snap-points-input': { type: 'snap-points-input' },
	'snap-point-requested': { type: 'snap-point-requested', value: 1 },
	'swipe-pressed': { type: 'swipe-pressed', pointer: pointer(0, 10) },
	'swipe-moved': { type: 'swipe-moved', pointer: pointer(30, 50) },
	'swipe-released': { type: 'swipe-released', pointer: pointer(20, 2000) },
	'swipe-cancelled': { type: 'swipe-cancelled', pointerId: 1 },
	'swipe-close-answered': { type: 'swipe-close-answered', accepted: true },
	closed: { type: 'closed' },
	opened: { type: 'opened' },
	hidden: { type: 'hidden' },
	destroyed: { type: 'destroyed' },
	'snap-change-cancelled': { type: 'snap-change-cancelled', ask: 1 },
	'snap-change-cancelled/stale': { type: 'snap-change-cancelled', ask: 7 },
	'snap-change-answered': { type: 'snap-change-answered', ask: 1 },
	'snap-change-answered/stale': { type: 'snap-change-answered', ask: 7 },
};

const table: Record<Row, Record<Column, string>> = {
	settled: {
		measured: 'settled resting | ',
		'snap-point-input': 'settled resting | ',
		'snap-points-input': 'settled resting | ',
		'snap-point-requested': 'asking resting | ask-snap-point-change',
		'swipe-pressed': 'settled pressed | capture-pointer',
		'swipe-moved': 'settled resting | ',
		'swipe-released': 'settled resting | ',
		'swipe-cancelled': 'settled resting | ',
		'swipe-close-answered': 'settled resting | ',
		closed: 'asking resting | ask-snap-point-change',
		opened: 'settled resting | ',
		hidden: 'settled resting | ',
		destroyed: 'settled destroyed | ',
		'snap-change-cancelled': 'settled resting | ',
		'snap-change-cancelled/stale': 'settled resting | ',
		'snap-change-answered': 'settled resting | ',
		'snap-change-answered/stale': 'settled resting | ',
	},
	asking: {
		measured: 'settled resting | emit-snap-point-change',
		'snap-point-input': 'settled resting | emit-snap-point-change',
		'snap-points-input': 'settled resting | emit-snap-point-change',
		'snap-point-requested': 'asking resting | emit-snap-point-change ask-snap-point-change',
		'swipe-pressed': 'settled pressed | emit-snap-point-change capture-pointer',
		'swipe-moved': 'settled resting | emit-snap-point-change',
		'swipe-released': 'settled resting | emit-snap-point-change',
		'swipe-cancelled': 'settled resting | emit-snap-point-change',
		'swipe-close-answered': 'settled resting | emit-snap-point-change',
		closed: 'asking resting | emit-snap-point-change ask-snap-point-change',
		opened: 'settled resting | emit-snap-point-change',
		hidden: 'settled resting | emit-snap-point-change',
		destroyed: 'settled destroyed | emit-snap-point-change',
		'snap-change-cancelled': 'asking resting | ',
		'snap-change-cancelled/stale': 'asking resting | ',
		'snap-change-answered': 'settled resting | emit-snap-point-change',
		'snap-change-answered/stale': 'asking resting | ',
	},
};

function outcome(row: Row, column: Column): string {
	const step = nextBrnDrawerProgramState(rows[row], columns[column], context);
	return `${step.state.kind} ${step.state.drawer.kind} | ${step.commands.map((command) => command.type).join(' ')}`;
}

describe('BrnDrawer program transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		expect(outcome(row, column)).toBe(table[row][column]);
	});

	it('holds a snap point change back until the parent has answered', () => {
		expect(selected(rows.asking)).toBe(1);
		const allowed = nextBrnDrawerProgramState(rows.asking, { type: 'snap-change-answered', ask: 1 }, context);
		expect(selected(allowed.state)).toBe(0.5);
	});

	it('keeps the old snap point and emits nothing when the parent cancels before the answer', () => {
		const cancelled = nextBrnDrawerProgramState(rows.asking, { type: 'snap-change-cancelled', ask: 1 }, context).state;
		const step = nextBrnDrawerProgramState(cancelled, { type: 'snap-change-answered', ask: 1 }, context);
		expect(selected(step.state)).toBe(1);
		expect(step.commands).toEqual([]);
	});

	it('ignores a cancel that arrives after the answer', () => {
		const answered = nextBrnDrawerProgramState(rows.asking, { type: 'snap-change-answered', ask: 1 }, context).state;
		const late = nextBrnDrawerProgramState(answered, { type: 'snap-change-cancelled', ask: 1 }, context);
		expect(selected(late.state)).toBe(0.5);
	});

	it('numbers each ask, so an answer to an earlier ask does not settle a later one', () => {
		const second = nextBrnDrawerProgramState(rows.asking, { type: 'snap-point-requested', value: 1 }, context);
		expect(second.state.asks).toBe(2);
		expect(nextBrnDrawerProgramState(second.state, { type: 'snap-change-answered', ask: 1 }, context).state.kind).toBe(
			'asking',
		);
	});
});
