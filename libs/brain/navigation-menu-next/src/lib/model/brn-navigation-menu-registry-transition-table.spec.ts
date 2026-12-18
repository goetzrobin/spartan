import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type BrnNavigationMenuEntries,
	type BrnNavigationMenuRegistryEvent,
	emptyBrnNavigationMenuEntries,
	nextBrnNavigationMenuRegistry,
} from './brn-navigation-menu-registry-model';

type Entries = BrnNavigationMenuEntries<string, string, string, string>;
type Event = BrnNavigationMenuRegistryEvent<string, string, string, string>;

const starts = {
	live: emptyBrnNavigationMenuEntries<string, string, string, string>(),
	'live/registered': { kind: 'live', items: ['i1'], stops: ['s1'], viewports: ['v1'], contents: ['c1'] },
} satisfies Record<string, Entries>;

const columns = {
	'item-registered': { type: 'item-registered', item: 'i1' },
	'item-registered/new': { type: 'item-registered', item: 'i2' },
	'item-unregistered': { type: 'item-unregistered', item: 'i1' },
	'stop-registered': { type: 'stop-registered', stop: 's1' },
	'stop-registered/new': { type: 'stop-registered', stop: 's2' },
	'stop-unregistered': { type: 'stop-unregistered', stop: 's1' },
	'viewport-registered': { type: 'viewport-registered', viewport: 'v1' },
	'viewport-registered/new': { type: 'viewport-registered', viewport: 'v2' },
	'viewport-unregistered': { type: 'viewport-unregistered', viewport: 'v1' },
	'content-registered': { type: 'content-registered', content: 'c1' },
	'content-registered/new': { type: 'content-registered', content: 'c2' },
	'content-unregistered': { type: 'content-unregistered', content: 'c1' },
} satisfies Record<string, Event>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'item-registered': 'live | i1 | - | - | - | []',
		'item-registered/new': 'live | i2 | - | - | - | []',
		'item-unregistered': 'live | - | - | - | - | []',
		'stop-registered': 'live | - | s1 | - | - | []',
		'stop-registered/new': 'live | - | s2 | - | - | []',
		'stop-unregistered': 'live | - | - | - | - | []',
		'viewport-registered': 'live | - | - | v1 | - | []',
		'viewport-registered/new': 'live | - | - | v2 | - | []',
		'viewport-unregistered': 'live | - | - | - | - | []',
		'content-registered': 'live | - | - | - | c1 | []',
		'content-registered/new': 'live | - | - | - | c2 | []',
		'content-unregistered': 'live | - | - | - | - | []',
	},
	'live/registered': {
		'item-registered': 'live | i1 | s1 | v1 | c1 | []',
		'item-registered/new': 'live | i1,i2 | s1 | v1 | c1 | []',
		'item-unregistered': 'live | - | s1 | v1 | c1 | []',
		'stop-registered': 'live | i1 | s1 | v1 | c1 | []',
		'stop-registered/new': 'live | i1 | s1,s2 | v1 | c1 | []',
		'stop-unregistered': 'live | i1 | - | v1 | c1 | []',
		'viewport-registered': 'live | i1 | s1 | v1 | c1 | []',
		'viewport-registered/new': 'live | i1 | s1 | v1,v2 | c1 | []',
		'viewport-unregistered': 'live | i1 | s1 | - | c1 | []',
		'content-registered': 'live | i1 | s1 | v1 | c1 | []',
		'content-registered/new': 'live | i1 | s1 | v1 | c1,c2 | []',
		'content-unregistered': 'live | i1 | s1 | v1 | - | []',
	},
};

function list(entries: readonly string[]): string {
	return entries.length === 0 ? '-' : entries.join(',');
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnNavigationMenuRegistry<string, string, string, string>(starts[row], columns[column]);
	const { state } = step;
	return [
		state.kind,
		list(state.items),
		list(state.stops),
		list(state.viewports),
		list(state.contents),
		JSON.stringify(step.commands),
	].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-navigation-menu-registry-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('navigation menu registry transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile(
				'navigation-menu-next/src/lib/model/brn-navigation-menu-registry-model.ts',
			);
			stateKinds = declared(source, 'interface BrnNavigationMenuEntries', 'kind');
			eventTypes = declared(source, 'type BrnNavigationMenuRegistryEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
