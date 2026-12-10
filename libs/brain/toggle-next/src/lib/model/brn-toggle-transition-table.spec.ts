import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnToggleEvent, BrnToggleState } from './brn-toggle-model';
import { nextBrnToggleState } from './brn-toggle-update';

const starts = {
	live: { kind: 'live' },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnToggleState>;

const columns = {
	activated: { type: 'activated', pressed: false, cause: 'click' },
	'activated/pressed': { type: 'activated', pressed: true, cause: 'click' },
	'program-toggle': { type: 'program-toggle', pressed: false },
	'program-toggle/pressed': { type: 'program-toggle', pressed: true },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, BrnToggleEvent<string>>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		activated: 'live | proposed | [{"type":"propose-change","pressed":true,"cause":"click"}]',
		'activated/pressed': 'live | proposed | [{"type":"propose-change","pressed":false,"cause":"click"}]',
		'program-toggle': 'live | proposed | [{"type":"propose-change","pressed":true,"cause":null}]',
		'program-toggle/pressed': 'live | proposed | [{"type":"propose-change","pressed":false,"cause":null}]',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		activated: 'destroyed | ignored | []',
		'activated/pressed': 'destroyed | ignored | []',
		'program-toggle': 'destroyed | ignored | []',
		'program-toggle/pressed': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnToggleState<string>(starts[row], columns[column]);
	return [step.state.kind, step.result.decision, JSON.stringify(step.commands)].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-toggle-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('toggle transition table', () => {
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
			const source = await commands.readFile('toggle-next/src/lib/model/brn-toggle-model.ts');
			stateKinds = declared(source, 'BrnToggleState', 'kind');
			eventTypes = declared(source, 'BrnToggleEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect(Object.keys(table).sort()).toEqual(stateKinds);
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
