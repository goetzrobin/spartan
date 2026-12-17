import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type BrnButtonAnnouncerEvent,
	type BrnButtonAnnouncerState,
	nextBrnButtonAnnouncerState,
} from './brn-button-announcer-model';

const starts = {
	idle: { kind: 'idle' },
	registering: { kind: 'registering', queue: ['a'] },
	ready: { kind: 'ready' },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnButtonAnnouncerState>;

const columns = {
	announce: { type: 'announce', id: 'b' },
	'region-registered': { type: 'region-registered' },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, BrnButtonAnnouncerEvent>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const table: Record<Row, Record<ColumnName, string>> = {
	idle: {
		announce: 'registering b | accepted | [{"type":"create-region"}]',
		'region-registered': 'idle | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	registering: {
		announce: 'registering a,b | accepted | []',
		'region-registered': 'ready | accepted | [{"type":"append","id":"a"}]',
		destroyed: 'destroyed | accepted | [{"type":"remove-region"}]',
	},
	ready: {
		announce: 'ready | accepted | [{"type":"append","id":"b"}]',
		'region-registered': 'ready | ignored | []',
		destroyed: 'destroyed | accepted | [{"type":"remove-region"}]',
	},
	destroyed: {
		announce: 'destroyed | ignored | []',
		'region-registered': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function describeState(state: BrnButtonAnnouncerState): string {
	return state.kind === 'registering' ? `${state.kind} ${state.queue.join(',')}` : state.kind;
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnButtonAnnouncerState(starts[row], columns[column]);
	return [describeState(step.state), step.result, JSON.stringify(step.commands)].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union} =`);
	if (start === -1) throw new Error(`${union} is not declared in brn-button-announcer-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

describe('button announcer transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	it('has a row for every state kind and a column for every event type', async () => {
		const source = await commands.readFile('button-next/src/lib/model/brn-button-announcer-model.ts');
		expect(Object.keys(table).sort()).toEqual(declared(source, 'BrnButtonAnnouncerState', 'kind'));
		expect(Object.keys(columns).sort()).toEqual(declared(source, 'BrnButtonAnnouncerEvent', 'type'));
		for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
	});
});
