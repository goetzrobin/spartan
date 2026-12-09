import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type BrnFieldWatchersEvent,
	type BrnFieldWatchersState,
	nextBrnFieldWatchersState,
} from './brn-field-watchers-model';

const starts = {
	live: { kind: 'live', own: false, inherited: false, members: [] },
	'live/members': { kind: 'live', own: false, inherited: false, members: ['a'] },
	'live/own': { kind: 'live', own: true, inherited: false, members: ['a'] },
	'live/inherited': { kind: 'live', own: false, inherited: true, members: ['a'] },
	destroyed: { kind: 'destroyed' },
} as const satisfies Record<string, BrnFieldWatchersState<string>>;
type Row = keyof typeof starts;

const columns = {
	'member-joined': { type: 'member-joined', member: 'b' },
	'member-joined/known': { type: 'member-joined', member: 'a' },
	'member-left': { type: 'member-left', member: 'a' },
	'member-left/unknown': { type: 'member-left', member: 'z' },
	'own-changed': { type: 'own-changed', disabled: true },
	'own-changed/off': { type: 'own-changed', disabled: false },
	'inherited-changed': { type: 'inherited-changed', disabled: true },
	'inherited-changed/off': { type: 'inherited-changed', disabled: false },
	pinged: { type: 'pinged' },
	destroyed: { type: 'destroyed' },
} as const satisfies Record<string, BrnFieldWatchersEvent<string>>;
type ColumnName = keyof typeof columns;

function changes(before: BrnFieldWatchersState<string>, after: BrnFieldWatchersState<string>): Record<string, unknown> {
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnFieldWatchersState<string>(starts[row], columns[column]);
	return [
		step.state.kind,
		step.result.decision,
		JSON.stringify(changes(starts[row], step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'member-joined': 'live | accepted | {"members":["b"]} | [{"type":"notify","members":["b"],"disabled":false}]',
		'member-joined/known': 'live | accepted | {"members":["a"]} | [{"type":"notify","members":["a"],"disabled":false}]',
		'member-left': 'live | ignored | {} | []',
		'member-left/unknown': 'live | ignored | {} | []',
		'own-changed': 'live | accepted | {"own":true} | []',
		'own-changed/off': 'live | ignored | {} | []',
		'inherited-changed': 'live | accepted | {"inherited":true} | []',
		'inherited-changed/off': 'live | ignored | {} | []',
		pinged: 'live | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'live/members': {
		'member-joined': 'live | accepted | {"members":["a","b"]} | [{"type":"notify","members":["b"],"disabled":false}]',
		'member-joined/known': 'live | ignored | {} | []',
		'member-left': 'live | accepted | {"members":[]} | []',
		'member-left/unknown': 'live | ignored | {} | []',
		'own-changed': 'live | accepted | {"own":true} | [{"type":"notify","members":["a"],"disabled":true}]',
		'own-changed/off': 'live | ignored | {} | []',
		'inherited-changed': 'live | accepted | {"inherited":true} | [{"type":"notify","members":["a"],"disabled":true}]',
		'inherited-changed/off': 'live | ignored | {} | []',
		pinged: 'live | accepted | {} | [{"type":"notify","members":["a"],"disabled":false}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'live/own': {
		'member-joined': 'live | accepted | {"members":["a","b"]} | [{"type":"notify","members":["b"],"disabled":true}]',
		'member-joined/known': 'live | ignored | {} | []',
		'member-left': 'live | accepted | {"members":[]} | []',
		'member-left/unknown': 'live | ignored | {} | []',
		'own-changed': 'live | ignored | {} | []',
		'own-changed/off': 'live | accepted | {"own":false} | [{"type":"notify","members":["a"],"disabled":false}]',
		'inherited-changed': 'live | accepted | {"inherited":true} | []',
		'inherited-changed/off': 'live | ignored | {} | []',
		pinged: 'live | accepted | {} | [{"type":"notify","members":["a"],"disabled":true}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'live/inherited': {
		'member-joined': 'live | accepted | {"members":["a","b"]} | [{"type":"notify","members":["b"],"disabled":true}]',
		'member-joined/known': 'live | ignored | {} | []',
		'member-left': 'live | accepted | {"members":[]} | []',
		'member-left/unknown': 'live | ignored | {} | []',
		'own-changed': 'live | accepted | {"own":true} | []',
		'own-changed/off': 'live | ignored | {} | []',
		'inherited-changed': 'live | ignored | {} | []',
		'inherited-changed/off':
			'live | accepted | {"inherited":false} | [{"type":"notify","members":["a"],"disabled":false}]',
		pinged: 'live | accepted | {} | [{"type":"notify","members":["a"],"disabled":true}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'member-joined': 'destroyed | ignored | {} | []',
		'member-joined/known': 'destroyed | ignored | {} | []',
		'member-left': 'destroyed | ignored | {} | []',
		'member-left/unknown': 'destroyed | ignored | {} | []',
		'own-changed': 'destroyed | ignored | {} | []',
		'own-changed/off': 'destroyed | ignored | {} | []',
		'inherited-changed': 'destroyed | ignored | {} | []',
		'inherited-changed/off': 'destroyed | ignored | {} | []',
		pinged: 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-field-watchers-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('field watchers transition table', () => {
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
			const source = await commands.readFile('field-next/src/lib/model/brn-field-watchers-model.ts');
			stateKinds = declared(source, 'BrnFieldWatchersState', 'kind');
			eventTypes = declared(source, 'BrnFieldWatchersEvent', 'type');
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
