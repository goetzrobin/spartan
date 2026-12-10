import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type BrnFieldBindersEvent,
	type BrnFieldBindersState,
	nextBrnFieldBindersState,
} from './brn-field-binders-model';

type Member = { readonly source: string };
const A: Member = { source: 'a' };
const B: Member = { source: 'b' };

const starts = {
	live: { kind: 'live', members: [] },
	'live/members': { kind: 'live', members: [A] },
	destroyed: { kind: 'destroyed' },
} as const satisfies Record<string, BrnFieldBindersState<Member>>;
type Row = keyof typeof starts;

const columns = {
	'member-joined': { type: 'member-joined', member: B },
	'member-joined/known': { type: 'member-joined', member: A },
	'member-left': { type: 'member-left', member: A },
	'member-left/unknown': { type: 'member-left', member: B },
	'bind-requested': { type: 'bind-requested', source: 'a', control: 'control-1' },
	'bind-requested/released': { type: 'bind-requested', source: 'a', control: null },
	'bind-requested/other': { type: 'bind-requested', source: 'z', control: 'control-1' },
	'claims-offered': { type: 'claims-offered', except: 'z' },
	'claims-offered/except': { type: 'claims-offered', except: 'a' },
	destroyed: { type: 'destroyed' },
} as const satisfies Record<string, BrnFieldBindersEvent<Member, string>>;
type ColumnName = keyof typeof columns;

function changes(before: BrnFieldBindersState<Member>, after: BrnFieldBindersState<Member>): Record<string, unknown> {
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnFieldBindersState<Member, string>(starts[row], columns[column]);
	return [
		step.state.kind,
		step.result.decision,
		JSON.stringify(changes(starts[row], step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'member-joined': 'live | accepted | {"members":[{"source":"b"}]} | []',
		'member-joined/known': 'live | accepted | {"members":[{"source":"a"}]} | []',
		'member-left': 'live | ignored | {} | []',
		'member-left/unknown': 'live | ignored | {} | []',
		'bind-requested': 'live | ignored | {} | []',
		'bind-requested/released': 'live | ignored | {} | []',
		'bind-requested/other': 'live | ignored | {} | []',
		'claims-offered': 'live | ignored | {} | []',
		'claims-offered/except': 'live | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'live/members': {
		'member-joined': 'live | accepted | {"members":[{"source":"a"},{"source":"b"}]} | []',
		'member-joined/known': 'live | ignored | {} | []',
		'member-left': 'live | accepted | {"members":[]} | []',
		'member-left/unknown': 'live | ignored | {} | []',
		'bind-requested': 'live | accepted | {} | [{"type":"bind-member","member":{"source":"a"},"control":"control-1"}]',
		'bind-requested/released': 'live | accepted | {} | [{"type":"bind-member","member":{"source":"a"},"control":null}]',
		'bind-requested/other': 'live | ignored | {} | []',
		'claims-offered': 'live | accepted | {} | [{"type":"offer-claim","members":[{"source":"a"}]}]',
		'claims-offered/except': 'live | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'member-joined': 'destroyed | ignored | {} | []',
		'member-joined/known': 'destroyed | ignored | {} | []',
		'member-left': 'destroyed | ignored | {} | []',
		'member-left/unknown': 'destroyed | ignored | {} | []',
		'bind-requested': 'destroyed | ignored | {} | []',
		'bind-requested/released': 'destroyed | ignored | {} | []',
		'bind-requested/other': 'destroyed | ignored | {} | []',
		'claims-offered': 'destroyed | ignored | {} | []',
		'claims-offered/except': 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-field-binders-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('field forms binders transition table', () => {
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
			const source = await commands.readFile('field-next/src/lib/model/brn-field-binders-model.ts');
			stateKinds = declared(source, 'BrnFieldBindersState', 'kind');
			eventTypes = declared(source, 'BrnFieldBindersEvent', 'type');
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
