import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type BrnFieldDisplayEvent,
	type BrnFieldDisplayState,
	nextBrnFieldDisplayState,
} from './brn-field-display-model';

const starts = {
	live: { kind: 'live', members: [] },
	'live/members': { kind: 'live', members: ['a'] },
	destroyed: { kind: 'destroyed' },
} as const satisfies Record<string, BrnFieldDisplayState<string>>;
type Row = keyof typeof starts;

const columns = {
	'member-joined': { type: 'member-joined', member: 'b' },
	'member-joined/known': { type: 'member-joined', member: 'a' },
	'member-left': { type: 'member-left', member: 'a' },
	'member-left/unknown': { type: 'member-left', member: 'z' },
	'display-changed': { type: 'display-changed' },
	destroyed: { type: 'destroyed' },
} as const satisfies Record<string, BrnFieldDisplayEvent<string>>;
type ColumnName = keyof typeof columns;

function changes(before: BrnFieldDisplayState<string>, after: BrnFieldDisplayState<string>): Record<string, unknown> {
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnFieldDisplayState<string>(starts[row], columns[column]);
	return [
		step.state.kind,
		step.result.decision,
		JSON.stringify(changes(starts[row], step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'member-joined': 'live | accepted | {"members":["b"]} | []',
		'member-joined/known': 'live | accepted | {"members":["a"]} | []',
		'member-left': 'live | ignored | {} | []',
		'member-left/unknown': 'live | ignored | {} | []',
		'display-changed': 'live | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'live/members': {
		'member-joined': 'live | accepted | {"members":["a","b"]} | []',
		'member-joined/known': 'live | ignored | {} | []',
		'member-left': 'live | accepted | {"members":[]} | []',
		'member-left/unknown': 'live | ignored | {} | []',
		'display-changed': 'live | accepted | {} | [{"type":"notify-display","members":["a"]}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'member-joined': 'destroyed | ignored | {} | []',
		'member-joined/known': 'destroyed | ignored | {} | []',
		'member-left': 'destroyed | ignored | {} | []',
		'member-left/unknown': 'destroyed | ignored | {} | []',
		'display-changed': 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-field-display-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('field display transition table', () => {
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
			const source = await commands.readFile('field-next/src/lib/model/brn-field-display-model.ts');
			stateKinds = declared(source, 'BrnFieldDisplayState', 'kind');
			eventTypes = declared(source, 'BrnFieldDisplayEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			for (const row of Object.keys(table) as Row[]) {
				expect(Object.keys(table[row])).toEqual(Object.keys(columns));
			}
		});
	});
});
