import { describe, expect, it } from 'vitest';
import {
	type BrnPopoverSwipeGuardEvent,
	type BrnPopoverSwipeGuardState,
	brnInitialSwipeGuard,
	brnSwipeGuardAllowsOutsidePress,
	nextBrnSwipeGuard,
} from './brn-popover-swipe-guard';

type Row = 'idle' | 'swiping/a' | 'awaiting-release-click/a';
type Outcome = Row | 'swiping/b';
type Column =
	| 'swipe-started/a'
	| 'swipe-started/b'
	| 'swipe-finished/a'
	| 'swipe-finished/b'
	| 'pointer-pressed'
	| 'clicked/release'
	| 'clicked/other'
	| 'guard-removed/a'
	| 'guard-removed/b';

const rows: Record<Row, BrnPopoverSwipeGuardState> = {
	idle: brnInitialSwipeGuard(),
	'swiping/a': { kind: 'swiping', source: 'a' },
	'awaiting-release-click/a': { kind: 'awaiting-release-click', source: 'a' },
};

const columns: Record<Column, BrnPopoverSwipeGuardEvent> = {
	'swipe-started/a': { type: 'swipe-started', source: 'a' },
	'swipe-started/b': { type: 'swipe-started', source: 'b' },
	'swipe-finished/a': { type: 'swipe-finished', source: 'a' },
	'swipe-finished/b': { type: 'swipe-finished', source: 'b' },
	'pointer-pressed': { type: 'pointer-pressed' },
	'clicked/release': { type: 'clicked', release: true },
	'clicked/other': { type: 'clicked', release: false },
	'guard-removed/a': { type: 'guard-removed', source: 'a' },
	'guard-removed/b': { type: 'guard-removed', source: 'b' },
};

const table: Record<Row, Record<Column, Outcome>> = {
	idle: {
		'swipe-started/a': 'swiping/a',
		'swipe-started/b': 'swiping/b',
		'swipe-finished/a': 'idle',
		'swipe-finished/b': 'idle',
		'pointer-pressed': 'idle',
		'clicked/release': 'idle',
		'clicked/other': 'idle',
		'guard-removed/a': 'idle',
		'guard-removed/b': 'idle',
	},
	'swiping/a': {
		'swipe-started/a': 'swiping/a',
		'swipe-started/b': 'swiping/b',
		'swipe-finished/a': 'awaiting-release-click/a',
		'swipe-finished/b': 'swiping/a',
		'pointer-pressed': 'swiping/a',
		'clicked/release': 'swiping/a',
		'clicked/other': 'swiping/a',
		'guard-removed/a': 'idle',
		'guard-removed/b': 'swiping/a',
	},
	'awaiting-release-click/a': {
		'swipe-started/a': 'swiping/a',
		'swipe-started/b': 'swiping/b',
		'swipe-finished/a': 'awaiting-release-click/a',
		'swipe-finished/b': 'awaiting-release-click/a',
		'pointer-pressed': 'idle',
		'clicked/release': 'awaiting-release-click/a',
		'clicked/other': 'idle',
		'guard-removed/a': 'idle',
		'guard-removed/b': 'awaiting-release-click/a',
	},
};

function outcomeOf(state: BrnPopoverSwipeGuardState): string {
	return state.kind === 'idle' ? state.kind : `${state.kind}/${state.source}`;
}

describe('BrnPopover swipe guard transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		const step = nextBrnSwipeGuard(rows[row], columns[column]);
		expect(outcomeOf(step.state)).toBe(table[row][column]);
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
		expect(brnSwipeGuardAllowsOutsidePress(rows['swiping/a'])).toBe(false);
		expect(brnSwipeGuardAllowsOutsidePress(rows['awaiting-release-click/a'])).toBe(false);
	});

	it('keeps guarding one source while a second source is removed', () => {
		const started = nextBrnSwipeGuard(brnInitialSwipeGuard(), { type: 'swipe-started', source: 'a' });
		const sibling = nextBrnSwipeGuard(started.state, { type: 'guard-removed', source: 'b' });
		expect(brnSwipeGuardAllowsOutsidePress(sibling.state)).toBe(false);
	});
});
