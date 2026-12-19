import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnMenubarEvent, BrnMenubarState } from './brn-menubar-model';
import { nextBrnMenubarState } from './brn-menubar-model';

type Entry = 'A' | 'B' | 'C';

const starts = {
	live: { kind: 'live', entries: [], active: null },
	'live/registered': { kind: 'live', entries: ['A', 'B'], active: null },
	'live/active': { kind: 'live', entries: ['A', 'B'], active: 'A' },
} satisfies Record<string, BrnMenubarState<Entry>>;

const columns = {
	'trigger-registered': { type: 'trigger-registered', entry: 'A' },
	'trigger-registered/new': { type: 'trigger-registered', entry: 'C' },
	'trigger-removed': { type: 'trigger-removed', entry: 'A' },
	'trigger-removed/other': { type: 'trigger-removed', entry: 'B' },
	'trigger-focused': { type: 'trigger-focused', entry: 'B' },
	'trigger-focused/unregistered': { type: 'trigger-focused', entry: 'C' },
	'trigger-pressed': { type: 'trigger-pressed', entry: 'B' },
	'trigger-pressed/unregistered': { type: 'trigger-pressed', entry: 'C' },
} satisfies Record<string, BrnMenubarEvent<Entry>>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'trigger-registered': 'live | A | - | []',
		'trigger-registered/new': 'live | C | - | []',
		'trigger-removed': 'live |  | - | []',
		'trigger-removed/other': 'live |  | - | []',
		'trigger-focused': 'live |  | - | []',
		'trigger-focused/unregistered': 'live |  | - | []',
		'trigger-pressed': 'live |  | - | []',
		'trigger-pressed/unregistered': 'live |  | - | []',
	},
	'live/registered': {
		'trigger-registered': 'live | A,B | - | []',
		'trigger-registered/new': 'live | A,B,C | - | []',
		'trigger-removed': 'live | B | - | []',
		'trigger-removed/other': 'live | A | - | []',
		'trigger-focused': 'live | A,B | B | []',
		'trigger-focused/unregistered': 'live | A,B | - | []',
		'trigger-pressed': 'live | A,B | B | []',
		'trigger-pressed/unregistered': 'live | A,B | - | []',
	},
	'live/active': {
		'trigger-registered': 'live | A,B | A | []',
		'trigger-registered/new': 'live | A,B,C | A | []',
		'trigger-removed': 'live | B | - | []',
		'trigger-removed/other': 'live | A | A | []',
		'trigger-focused': 'live | A,B | B | []',
		'trigger-focused/unregistered': 'live | A,B | A | []',
		'trigger-pressed': 'live | A,B | B | []',
		'trigger-pressed/unregistered': 'live | A,B | A | []',
	},
};

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnMenubarState<Entry>(starts[row], columns[column]);
	return [step.state.kind, step.state.entries.join(','), step.state.active ?? '-', JSON.stringify(step.commands)].join(
		' | ',
	);
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-menubar-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('menubar transition table', () => {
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
			const source = await commands.readFile('menubar-next/src/lib/model/brn-menubar-model.ts');
			stateKinds = declared(source, 'BrnMenubarState', 'kind');
			eventTypes = declared(source, 'BrnMenubarEvent', 'type');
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
