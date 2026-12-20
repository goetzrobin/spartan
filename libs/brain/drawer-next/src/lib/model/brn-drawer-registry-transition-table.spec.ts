import { describe, expect, it } from 'vitest';
import {
	type BrnDrawerRegistryEvent,
	type BrnDrawerRegistryState,
	brnDrawerRegistryActive,
	brnDrawerRegistryReport,
	brnInitialDrawerRegistry,
	nextBrnDrawerRegistry,
} from './brn-drawer-registry';

type Drawer = 'a' | 'b';
type Row = 'tracking/none' | 'tracking/a-open';
type Column =
	'drawer-opened/a' | 'drawer-opened/b' | 'drawer-closed/a' | 'drawer-closed/b' | 'drawer-hidden/a' | 'drawer-hidden/b';

const rows: Record<Row, BrnDrawerRegistryState<Drawer>> = {
	'tracking/none': brnInitialDrawerRegistry<Drawer>(),
	'tracking/a-open': { kind: 'tracking', open: ['a'] },
};

const columns: Record<Column, BrnDrawerRegistryEvent<Drawer>> = {
	'drawer-opened/a': { type: 'drawer-opened', drawer: 'a' },
	'drawer-opened/b': { type: 'drawer-opened', drawer: 'b' },
	'drawer-closed/a': { type: 'drawer-closed', drawer: 'a' },
	'drawer-closed/b': { type: 'drawer-closed', drawer: 'b' },
	'drawer-hidden/a': { type: 'drawer-hidden', drawer: 'a' },
	'drawer-hidden/b': { type: 'drawer-hidden', drawer: 'b' },
};

const table: Record<Row, Record<Column, string>> = {
	'tracking/none': {
		'drawer-opened/a': 'a | 0',
		'drawer-opened/b': 'b | 0',
		'drawer-closed/a': ' | 0',
		'drawer-closed/b': ' | 0',
		'drawer-hidden/a': ' | 0',
		'drawer-hidden/b': ' | 0',
	},
	'tracking/a-open': {
		'drawer-opened/a': 'a | 0',
		'drawer-opened/b': 'a b | 0',
		'drawer-closed/a': ' | 0',
		'drawer-closed/b': 'a | 0',
		'drawer-hidden/a': 'a | 0',
		'drawer-hidden/b': 'a | 0',
	},
};

describe('BrnDrawer provider registry transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		const step = nextBrnDrawerRegistry(rows[row], columns[column]);
		expect(`${step.state.open.join(' ')} | ${step.commands.length}`).toBe(table[row][column]);
	});

	it('lists every state kind as a row and every event type as a column', () => {
		expect([...new Set(Object.values(rows).map((state) => state.kind))]).toEqual(['tracking']);
		expect([...new Set(Object.values(columns).map((event) => event.type))].sort()).toEqual([
			'drawer-closed',
			'drawer-hidden',
			'drawer-opened',
		]);
	});

	it('stays active until every open drawer is closed, and reports each drawer as itself', () => {
		const sent: BrnDrawerRegistryEvent<Drawer>[] = [];
		const report = brnDrawerRegistryReport<Drawer>('b', (event) => sent.push(event));
		report.opened();
		report.closed();
		report.hidden();
		const events: readonly BrnDrawerRegistryEvent<Drawer>[] = [
			{ type: 'drawer-opened', drawer: 'a' },
			...sent,
			{ type: 'drawer-closed', drawer: 'a' },
		];
		const active = events.map((_, index) =>
			brnDrawerRegistryActive(
				events
					.slice(0, index + 1)
					.reduce((state, event) => nextBrnDrawerRegistry(state, event).state, brnInitialDrawerRegistry<Drawer>()),
			),
		);
		expect(sent.map((event) => `${event.type}/${event.drawer}`)).toEqual([
			'drawer-opened/b',
			'drawer-closed/b',
			'drawer-hidden/b',
		]);
		expect(active).toEqual([true, true, true, true, false]);
	});
});
