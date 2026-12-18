import { describe, expect, it } from 'vitest';
import {
	type BrnDrawerNestingEvent,
	type BrnDrawerNestingState,
	brnDrawerNestedOpenCount,
	brnInitialDrawerNestingState,
	nextBrnDrawerNestingState,
} from './brn-drawer-nesting';

type Child = 'a' | 'b';
type Row = 'tracking/none' | 'tracking/a';
type Column = 'nested-drawer-opened/a' | 'nested-drawer-opened/b' | 'nested-drawer-closed/a' | 'nested-drawer-closed/b';

const rows: Record<Row, BrnDrawerNestingState<Child>> = {
	'tracking/none': brnInitialDrawerNestingState<Child>(),
	'tracking/a': { kind: 'tracking', open: ['a'] },
};

const columns: Record<Column, BrnDrawerNestingEvent<Child>> = {
	'nested-drawer-opened/a': { type: 'nested-drawer-opened', child: 'a' },
	'nested-drawer-opened/b': { type: 'nested-drawer-opened', child: 'b' },
	'nested-drawer-closed/a': { type: 'nested-drawer-closed', child: 'a' },
	'nested-drawer-closed/b': { type: 'nested-drawer-closed', child: 'b' },
};

const table: Record<Row, Record<Column, string>> = {
	'tracking/none': {
		'nested-drawer-opened/a': 'a',
		'nested-drawer-opened/b': 'b',
		'nested-drawer-closed/a': '',
		'nested-drawer-closed/b': '',
	},
	'tracking/a': {
		'nested-drawer-opened/a': 'a',
		'nested-drawer-opened/b': 'a b',
		'nested-drawer-closed/a': '',
		'nested-drawer-closed/b': 'a',
	},
};

describe('BrnDrawer nesting transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		const step = nextBrnDrawerNestingState(rows[row], columns[column]);
		expect(step.state.open.join(' ')).toBe(table[row][column]);
		expect(step.commands).toEqual([]);
	});

	it('lists every state kind as a row and every event type as a column', () => {
		expect([...new Set(Object.values(rows).map((state) => state.kind))]).toEqual(['tracking']);
		expect([...new Set(Object.values(columns).map((event) => event.type))].sort()).toEqual([
			'nested-drawer-closed',
			'nested-drawer-opened',
		]);
	});

	it('counts each open nested drawer and the drawers open inside it', () => {
		const inside: Record<Child, number> = { a: 2, b: 0 };
		const open: BrnDrawerNestingState<Child> = { kind: 'tracking', open: ['a', 'b'] };
		expect(brnDrawerNestedOpenCount(open, (child) => inside[child])).toBe(4);
		expect(brnDrawerNestedOpenCount(brnInitialDrawerNestingState<Child>(), () => 5)).toBe(0);
	});
});
