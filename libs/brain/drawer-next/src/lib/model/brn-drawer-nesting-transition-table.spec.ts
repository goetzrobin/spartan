import { describe, expect, it } from 'vitest';
import {
	type BrnDrawerNestingEvent,
	type BrnDrawerNestingState,
	brnDrawerFrontmostHeight,
	brnDrawerNestedOpenCount,
	brnDrawerNestedPresent,
	brnDrawerNestedReport,
	brnDrawerNestedSwiping,
	brnInitialDrawerNestingState,
	nextBrnDrawerNestingState,
} from './brn-drawer-nesting';

type Child = 'a' | 'b';
type Row = 'tracking/none' | 'tracking/a-open' | 'tracking/a-closing';
type Column =
	| 'nested-drawer-opened/a'
	| 'nested-drawer-opened/b'
	| 'nested-drawer-closed/a'
	| 'nested-drawer-closed/b'
	| 'nested-drawer-hidden/a'
	| 'nested-drawer-hidden/b';

const rows: Record<Row, BrnDrawerNestingState<Child>> = {
	'tracking/none': brnInitialDrawerNestingState<Child>(),
	'tracking/a-open': { kind: 'tracking', present: [{ kind: 'open', child: 'a' }] },
	'tracking/a-closing': { kind: 'tracking', present: [{ kind: 'closing', child: 'a' }] },
};

const columns: Record<Column, BrnDrawerNestingEvent<Child>> = {
	'nested-drawer-opened/a': { type: 'nested-drawer-opened', child: 'a' },
	'nested-drawer-opened/b': { type: 'nested-drawer-opened', child: 'b' },
	'nested-drawer-closed/a': { type: 'nested-drawer-closed', child: 'a' },
	'nested-drawer-closed/b': { type: 'nested-drawer-closed', child: 'b' },
	'nested-drawer-hidden/a': { type: 'nested-drawer-hidden', child: 'a' },
	'nested-drawer-hidden/b': { type: 'nested-drawer-hidden', child: 'b' },
};

const table: Record<Row, Record<Column, string>> = {
	'tracking/none': {
		'nested-drawer-opened/a': 'open:a | nested-drawer-present',
		'nested-drawer-opened/b': 'open:b | nested-drawer-present',
		'nested-drawer-closed/a': ' | ',
		'nested-drawer-closed/b': ' | ',
		'nested-drawer-hidden/a': ' | ',
		'nested-drawer-hidden/b': ' | ',
	},
	'tracking/a-open': {
		'nested-drawer-opened/a': 'open:a | ',
		'nested-drawer-opened/b': 'open:a open:b | ',
		'nested-drawer-closed/a': 'closing:a | ',
		'nested-drawer-closed/b': 'open:a | ',
		'nested-drawer-hidden/a': ' | nested-drawer-absent',
		'nested-drawer-hidden/b': 'open:a | ',
	},
	'tracking/a-closing': {
		'nested-drawer-opened/a': 'open:a | ',
		'nested-drawer-opened/b': 'closing:a open:b | ',
		'nested-drawer-closed/a': 'closing:a | ',
		'nested-drawer-closed/b': 'closing:a | ',
		'nested-drawer-hidden/a': ' | nested-drawer-absent',
		'nested-drawer-hidden/b': 'closing:a | ',
	},
};

function described(state: BrnDrawerNestingState<Child>): string {
	return state.present.map((entry) => `${entry.kind}:${entry.child}`).join(' ');
}

describe('BrnDrawer nesting transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		const step = nextBrnDrawerNestingState(rows[row], columns[column]);
		const commands = step.commands.map((command) => command.type).join(' ');
		expect(`${described(step.state)} | ${commands}`).toBe(table[row][column]);
	});

	it('lists every state kind as a row and every event type as a column', () => {
		expect([...new Set(Object.values(rows).map((state) => state.kind))]).toEqual(['tracking']);
		expect([...new Set(Object.values(columns).map((event) => event.type))].sort()).toEqual([
			'nested-drawer-closed',
			'nested-drawer-hidden',
			'nested-drawer-opened',
		]);
	});

	it('counts each open nested drawer and the drawers open inside it, and no closing one', () => {
		const inside: Record<Child, number> = { a: 2, b: 0 };
		const open: BrnDrawerNestingState<Child> = {
			kind: 'tracking',
			present: [
				{ kind: 'open', child: 'a' },
				{ kind: 'open', child: 'b' },
			],
		};
		expect(brnDrawerNestedOpenCount(open, (child) => inside[child])).toBe(4);
		expect(brnDrawerNestedOpenCount(rows['tracking/a-closing'], () => 5)).toBe(0);
		expect(brnDrawerNestedOpenCount(brnInitialDrawerNestingState<Child>(), () => 5)).toBe(0);
	});

	it('keeps a closing nested drawer present until it is hidden', () => {
		expect(brnDrawerNestedPresent(rows['tracking/a-closing'])).toBe(true);
		expect(brnDrawerNestedPresent(rows['tracking/none'])).toBe(false);
	});

	it('reads the frontmost height from the last open nested drawer that has one, else its own', () => {
		const heights: Record<Child, number> = { a: 120, b: 0 };
		const both: BrnDrawerNestingState<Child> = {
			kind: 'tracking',
			present: [
				{ kind: 'open', child: 'a' },
				{ kind: 'open', child: 'b' },
			],
		};
		expect(brnDrawerFrontmostHeight(both, 300, (child) => heights[child])).toBe(120);
		expect(brnDrawerFrontmostHeight(rows['tracking/a-closing'], 300, () => 120)).toBe(300);
		expect(brnDrawerFrontmostHeight(rows['tracking/none'], 0, () => 120)).toBe(0);
		expect(brnDrawerFrontmostHeight(rows['tracking/a-open'], Number.NaN, () => Infinity)).toBe(0);
	});

	it('reports a nested swipe only from an open nested drawer', () => {
		expect(
			brnDrawerNestedSwiping(
				rows['tracking/a-open'],
				() => true,
				() => false,
			),
		).toBe(true);
		expect(
			brnDrawerNestedSwiping(
				rows['tracking/a-open'],
				() => false,
				() => true,
			),
		).toBe(true);
		expect(
			brnDrawerNestedSwiping(
				rows['tracking/a-open'],
				() => false,
				() => false,
			),
		).toBe(false);
		expect(
			brnDrawerNestedSwiping(
				rows['tracking/a-closing'],
				() => true,
				() => true,
			),
		).toBe(false);
	});

	it('releases closed drawers once they are removed [drw-51]', () => {
		const events: readonly BrnDrawerNestingEvent<Child>[] = [
			{ type: 'nested-drawer-opened', child: 'a' },
			{ type: 'nested-drawer-opened', child: 'b' },
			{ type: 'nested-drawer-closed', child: 'a' },
			{ type: 'nested-drawer-hidden', child: 'a' },
		];
		const state = events.reduce(
			(current, event) => nextBrnDrawerNestingState(current, event).state,
			brnInitialDrawerNestingState<Child>(),
		);
		expect(state.present.map((entry) => entry.child)).toEqual(['b']);
	});

	it('binds a nested report to the one child it was attached for', () => {
		const sent: BrnDrawerNestingEvent<Child>[] = [];
		const report = brnDrawerNestedReport<Child>('a', (event) => sent.push(event));
		report.opened();
		report.closed();
		report.hidden();
		expect(sent).toEqual([
			{ type: 'nested-drawer-opened', child: 'a' },
			{ type: 'nested-drawer-closed', child: 'a' },
			{ type: 'nested-drawer-hidden', child: 'a' },
		]);
	});
});
