import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerSelectedSnapPoint } from './brn-drawer-derived';
import type { BrnDrawerContext, BrnDrawerLayout, BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import {
	type BrnDrawerProgramEvent,
	type BrnDrawerProgramState,
	brnInitialDrawerProgramState,
	nextBrnDrawerProgramState,
} from './brn-drawer-program';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };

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
	return { clientX: brnPx(0), clientY: brnPx(y), time: brnMs(time) };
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

type Row = 'settled' | 'asking' | 'asking/cancelled';

const rows: Record<Row, BrnDrawerProgramState> = {
	settled: after([]),
	asking: after([{ type: 'snap-point-requested', value: 0.5 }]),
	'asking/cancelled': after([
		{ type: 'snap-point-requested', value: 0.5 },
		{ type: 'snap-change-cancelled', ask: 1 },
	]),
};

type Column =
	| 'measured'
	| 'popup-unmounted'
	| 'snap-point-input'
	| 'snap-points-input'
	| 'snap-point-requested'
	| 'swipe-pressed'
	| 'swipe-moved'
	| 'swipe-moved-unpressed'
	| 'swipe-released'
	| 'swipe-pointer-cancelled'
	| 'swipe-cancelled'
	| 'swipe-moved-other-button'
	| 'swipe-close-answered'
	| 'open-input-frame-ended/completed'
	| 'open-input-frame-ended/refused'
	| 'closed'
	| 'opened'
	| 'hidden'
	| 'nested-drawer-present'
	| 'nested-drawer-absent'
	| 'destroyed'
	| 'snap-change-cancelled'
	| 'snap-change-cancelled/stale'
	| 'snap-change-answered'
	| 'snap-change-answered/stale';

const columns: Record<Column, BrnDrawerProgramEvent> = {
	measured: { type: 'measured', layout },
	'popup-unmounted': { type: 'popup-unmounted' },
	'snap-point-input': { type: 'snap-point-input', input: { kind: 'set', value: 1 } },
	'snap-points-input': { type: 'snap-points-input' },
	'snap-point-requested': { type: 'snap-point-requested', value: 1 },
	'swipe-pressed': { type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
	'swipe-moved': { type: 'swipe-moved', source: mouse, pointer: pointer(30, 50) },
	'swipe-moved-unpressed': { type: 'swipe-moved-unpressed', source: mouse, pointer: pointer(30, 50) },
	'swipe-released': { type: 'swipe-released', source: mouse, time: brnMs(2000) },
	'swipe-pointer-cancelled': { type: 'swipe-pointer-cancelled', source: mouse, time: brnMs(2000) },
	'swipe-cancelled': { type: 'swipe-cancelled', source: mouse },
	'swipe-moved-other-button': { type: 'swipe-moved-other-button', source: mouse },
	'swipe-close-answered': { type: 'swipe-close-answered', answer: 'closing' },
	'open-input-frame-ended/completed': { type: 'open-input-frame-ended', outcome: 'completed' },
	'open-input-frame-ended/refused': { type: 'open-input-frame-ended', outcome: 'refused' },
	closed: { type: 'closed', reason: 'escape-key' },
	opened: { type: 'opened' },
	hidden: { type: 'hidden' },
	'nested-drawer-present': { type: 'nested-drawer-present' },
	'nested-drawer-absent': { type: 'nested-drawer-absent' },
	destroyed: { type: 'destroyed' },
	'snap-change-cancelled': { type: 'snap-change-cancelled', ask: 1 },
	'snap-change-cancelled/stale': { type: 'snap-change-cancelled', ask: 7 },
	'snap-change-answered': { type: 'snap-change-answered', ask: 1 },
	'snap-change-answered/stale': { type: 'snap-change-answered', ask: 7 },
};

const table: Record<Row, Record<Column, string>> = {
	settled: {
		measured: 'settled resting | ',
		'popup-unmounted': 'settled resting:popup-unmounted | ',
		'snap-point-input': 'settled resting | ',
		'snap-points-input': 'settled resting | ',
		'snap-point-requested': 'asking resting | ask-snap-point-change',
		'swipe-pressed': 'settled pressed | capture-pointer',
		'swipe-moved': 'settled resting | ',
		'swipe-moved-unpressed': 'settled resting | ',
		'swipe-released': 'settled resting | ',
		'swipe-pointer-cancelled': 'settled resting | ',
		'swipe-cancelled': 'settled resting | ',
		'swipe-moved-other-button': 'settled resting | ',
		'swipe-close-answered': 'settled resting | ',
		'open-input-frame-ended/completed': 'settled resting | ',
		'open-input-frame-ended/refused': 'settled resting | ',
		closed: 'asking resting | ask-snap-point-change',
		opened: 'settled resting | listen-touch-moves',
		hidden: 'settled resting | ',
		'nested-drawer-present': 'settled resting | ',
		'nested-drawer-absent': 'settled resting | ',
		destroyed: 'settled destroyed | unlisten-touch-moves',
		'snap-change-cancelled': 'settled resting | ',
		'snap-change-cancelled/stale': 'settled resting | ',
		'snap-change-answered': 'settled resting | ',
		'snap-change-answered/stale': 'settled resting | ',
	},
	asking: {
		measured: 'asking resting | ',
		'popup-unmounted': 'asking resting | ',
		'snap-point-input': 'asking resting | ',
		'snap-points-input': 'asking resting | ',
		'snap-point-requested': 'asking resting | ',
		'swipe-pressed': 'asking resting | ',
		'swipe-moved': 'asking resting | ',
		'swipe-moved-unpressed': 'asking resting | ',
		'swipe-released': 'asking resting | ',
		'swipe-pointer-cancelled': 'asking resting | ',
		'swipe-cancelled': 'asking resting | ',
		'swipe-moved-other-button': 'asking resting | ',
		'swipe-close-answered': 'asking resting | ',
		'open-input-frame-ended/completed': 'asking resting | ',
		'open-input-frame-ended/refused': 'asking resting | ',
		closed: 'asking resting | ',
		opened: 'asking resting | ',
		hidden: 'asking resting | ',
		'nested-drawer-present': 'asking resting | ',
		'nested-drawer-absent': 'asking resting | ',
		destroyed: 'asking resting | ',
		'snap-change-cancelled': 'asking resting | ',
		'snap-change-cancelled/stale': 'asking resting | ',
		'snap-change-answered': 'settled resting | emit-snap-point-change',
		'snap-change-answered/stale': 'asking resting | ',
	},
	'asking/cancelled': {
		measured: 'asking resting | ',
		'popup-unmounted': 'asking resting | ',
		'snap-point-input': 'asking resting | ',
		'snap-points-input': 'asking resting | ',
		'snap-point-requested': 'asking resting | ',
		'swipe-pressed': 'asking resting | ',
		'swipe-moved': 'asking resting | ',
		'swipe-moved-unpressed': 'asking resting | ',
		'swipe-released': 'asking resting | ',
		'swipe-pointer-cancelled': 'asking resting | ',
		'swipe-cancelled': 'asking resting | ',
		'swipe-moved-other-button': 'asking resting | ',
		'swipe-close-answered': 'asking resting | ',
		'open-input-frame-ended/completed': 'asking resting | ',
		'open-input-frame-ended/refused': 'asking resting | ',
		closed: 'asking resting | ',
		opened: 'asking resting | ',
		hidden: 'asking resting | ',
		'nested-drawer-present': 'asking resting | ',
		'nested-drawer-absent': 'asking resting | ',
		destroyed: 'asking resting | ',
		'snap-change-cancelled': 'asking resting | ',
		'snap-change-cancelled/stale': 'asking resting | ',
		'snap-change-answered': 'settled resting | ',
		'snap-change-answered/stale': 'asking resting | ',
	},
};

function outcome(row: Row, column: Column): string {
	const step = nextBrnDrawerProgramState(rows[row], columns[column], context);
	const drawer = step.state.drawer;
	const popup = drawer.kind !== 'destroyed' && drawer.popup === 'unmounted' ? ':popup-unmounted' : '';
	return `${step.state.kind} ${drawer.kind}${popup} | ${step.commands.map((command) => command.type).join(' ')}`;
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

	it('keeps events that arrive while asking, in order, until the ask is answered', () => {
		const queued = nextBrnDrawerProgramState(rows.asking, { type: 'snap-point-requested', value: 1 }, context);
		expect(queued.commands).toEqual([]);
		const step = nextBrnDrawerProgramState(queued.state, { type: 'snap-change-answered', ask: 1 }, context);
		expect(step.state.kind).toBe('asking');
		expect(step.state.asks).toBe(2);
		expect(step.commands.map((command) => command.type)).toEqual(['emit-snap-point-change', 'ask-snap-point-change']);
	});

	it('honours a cancel that follows a snap point set from the same handler', () => {
		const requested = nextBrnDrawerProgramState(rows.asking, { type: 'snap-point-requested', value: 1 }, context).state;
		const cancelled = nextBrnDrawerProgramState(requested, { type: 'snap-change-cancelled', ask: 1 }, context).state;
		const step = nextBrnDrawerProgramState(cancelled, { type: 'snap-change-answered', ask: 1 }, context);
		expect(step.commands.map((command) => command.type)).toEqual(['ask-snap-point-change']);
		expect(selected(step.state)).toBe(1);
		const second = nextBrnDrawerProgramState(step.state, { type: 'snap-change-answered', ask: 2 }, context);
		expect(second.commands).toEqual([{ type: 'emit-snap-point-change', change: { kind: 'requested', value: 1 } }]);
	});

	it('lists every state kind and answer as a row and every event type as a column', () => {
		expect(
			Object.values(rows).map((state) => (state.kind === 'asking' ? `asking/${state.answer}` : state.kind)),
		).toEqual(['settled', 'asking/allowed', 'asking/cancelled']);
		expect([...new Set(Object.values(columns).map((event) => event.type))].sort()).toEqual(
			[
				'closed',
				'destroyed',
				'hidden',
				'measured',
				'popup-unmounted',
				'nested-drawer-absent',
				'nested-drawer-present',
				'open-input-frame-ended',
				'opened',
				'snap-change-answered',
				'snap-change-cancelled',
				'snap-point-input',
				'snap-point-requested',
				'snap-points-input',
				'swipe-cancelled',
				'swipe-close-answered',
				'swipe-moved',
				'swipe-moved-other-button',
				'swipe-moved-unpressed',
				'swipe-pressed',
				'swipe-released',
				'swipe-pointer-cancelled',
			].sort(),
		);
	});
});
