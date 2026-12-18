import { describe, expect, it } from 'vitest';
import {
	type BrnPopoverSwipeGuardEvent,
	type BrnPopoverSwipeGuardState,
	brnInitialSwipeGuard,
	brnSwipeGuardAllowsOutsidePress,
	nextBrnSwipeGuard,
} from './brn-popover-swipe-guard';

type Row = BrnPopoverSwipeGuardState['kind'];
type Column =
	'swipe-started' | 'swipe-finished' | 'pointer-pressed' | 'clicked/release' | 'clicked/other' | 'guard-removed';

const rows: Record<Row, BrnPopoverSwipeGuardState> = {
	idle: brnInitialSwipeGuard(),
	swiping: { kind: 'swiping' },
	'awaiting-release-click': { kind: 'awaiting-release-click' },
};

const columns: Record<Column, BrnPopoverSwipeGuardEvent> = {
	'swipe-started': { type: 'swipe-started' },
	'swipe-finished': { type: 'swipe-finished' },
	'pointer-pressed': { type: 'pointer-pressed' },
	'clicked/release': { type: 'clicked', release: true },
	'clicked/other': { type: 'clicked', release: false },
	'guard-removed': { type: 'guard-removed' },
};

const table: Record<Row, Record<Column, Row>> = {
	idle: {
		'swipe-started': 'swiping',
		'swipe-finished': 'idle',
		'pointer-pressed': 'idle',
		'clicked/release': 'idle',
		'clicked/other': 'idle',
		'guard-removed': 'idle',
	},
	swiping: {
		'swipe-started': 'swiping',
		'swipe-finished': 'awaiting-release-click',
		'pointer-pressed': 'swiping',
		'clicked/release': 'swiping',
		'clicked/other': 'swiping',
		'guard-removed': 'idle',
	},
	'awaiting-release-click': {
		'swipe-started': 'swiping',
		'swipe-finished': 'awaiting-release-click',
		'pointer-pressed': 'idle',
		'clicked/release': 'awaiting-release-click',
		'clicked/other': 'idle',
		'guard-removed': 'idle',
	},
};

describe('BrnPopover swipe guard transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		const step = nextBrnSwipeGuard(rows[row], columns[column]);
		expect(step.state.kind).toBe(table[row][column]);
		expect(step.commands).toEqual([]);
	});

	it('lists every state kind as a row and every event type as a column', () => {
		expect(Object.values(rows).map((state) => state.kind)).toEqual(['idle', 'swiping', 'awaiting-release-click']);
		expect([...new Set(Object.values(columns).map((event) => event.type))].sort()).toEqual([
			'clicked',
			'guard-removed',
			'pointer-pressed',
			'swipe-finished',
			'swipe-started',
		]);
	});

	it('lets an outside press dismiss only while no swipe is guarded', () => {
		expect(brnSwipeGuardAllowsOutsidePress(rows.idle)).toBe(true);
		expect(brnSwipeGuardAllowsOutsidePress(rows.swiping)).toBe(false);
		expect(brnSwipeGuardAllowsOutsidePress(rows['awaiting-release-click'])).toBe(false);
	});
});
