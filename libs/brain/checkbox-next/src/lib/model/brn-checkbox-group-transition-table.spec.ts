import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type {
	BrnCheckboxGroupContext,
	BrnCheckboxGroupEvent,
	BrnCheckboxGroupMemberFacts,
	BrnCheckboxGroupState,
} from './brn-checkbox-group-model';
import { brnInitialCheckboxGroupState } from './brn-checkbox-group-model';
import { nextBrnCheckboxGroupState } from './brn-checkbox-group-steps';
import {
	brnCheckboxGroupControls,
	brnCheckboxGroupDisabledValues,
	brnCheckboxGroupMarks,
	brnCheckboxGroupMembers,
	brnCheckboxGroupParent,
} from './brn-checkbox-group-views';

type Member = 'A' | 'B' | 'C' | 'P';
type State = BrnCheckboxGroupState<Member>;
type Event = BrnCheckboxGroupEvent<Member, string>;

const facts: Record<Member, BrnCheckboxGroupMemberFacts> = {
	A: { value: 'a', child: true, disabled: false, id: 'id-a' },
	B: { value: 'b', child: true, disabled: false, id: 'id-b' },
	C: { value: 'c', child: true, disabled: true, id: 'id-c' },
	P: { value: null, child: false, disabled: false, id: 'id-p' },
};

function contextOf(value: readonly string[]): BrnCheckboxGroupContext<Member> {
	return { value, allValues: ['a', 'b', 'c'], facts: (member) => facts[member] };
}

const members: readonly Member[] = ['P', 'A', 'B', 'C'];
const live = { kind: 'live', cycle: 'mixed', snapshot: { kind: 'unset' }, pending: { kind: 'none' }, members } as const;

const starts = {
	live,
	'live/snapshot': { ...live, snapshot: { kind: 'set', value: ['a'] } },
	'live/on': { ...live, cycle: 'on', snapshot: { kind: 'set', value: ['a'] } },
	'live/off': { ...live, cycle: 'off', snapshot: { kind: 'set', value: ['a'] } },
	'live/pending-parent': { ...live, pending: { kind: 'parent', cycle: 'on', snapshot: ['a'] } },
	'live/pending-child': { ...live, cycle: 'on', pending: { kind: 'child', snapshot: ['a', 'b'] } },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, State>;

interface Column {
	readonly event: Event;
	readonly value: readonly string[];
}

const columns = {
	'member-added': { event: { type: 'member-added', member: 'A' }, value: [] },
	'member-removed': { event: { type: 'member-removed', member: 'A' }, value: [] },
	'child-toggled': { event: { type: 'child-toggled', value: 'b', checked: true, cause: 'click' }, value: ['a'] },
	'child-toggled/off': { event: { type: 'child-toggled', value: 'a', checked: false, cause: 'click' }, value: ['a'] },
	'parent-toggled': { event: { type: 'parent-toggled', cause: 'click' }, value: ['a'] },
	'parent-toggled/none': { event: { type: 'parent-toggled', cause: null }, value: [] },
	'change-settled': { event: { type: 'change-settled' }, value: ['a'] },
	'proposal-closed': { event: { type: 'proposal-closed' }, value: ['a'] },
	destroyed: { event: { type: 'destroyed' }, value: ['a'] },
} satisfies Record<string, Column>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const SAME = 'same | []';
const propose = (value: string, cause: string) => `[{"type":"propose-change","value":${value},"cause":${cause}}]`;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'member-added': SAME,
		'member-removed': 'live | {"members":["P","B","C"]} | []',
		'child-toggled': `live/pending-child | {"pending":{"kind":"child","snapshot":["a","b"]}} | ${propose('["a","b"]', '"click"')}`,
		'child-toggled/off': `live/pending-child | {"pending":{"kind":"child","snapshot":[]}} | ${propose('[]', '"click"')}`,
		'parent-toggled': `live/pending-parent | {"pending":{"kind":"parent","cycle":"on","snapshot":["a"]}} | ${propose('["a","b"]', '"click"')}`,
		'parent-toggled/none': `live/snapshot | {"snapshot":{"kind":"set","value":[]}} | ${propose('["a","b"]', 'null')}`,
		'change-settled': SAME,
		'proposal-closed': SAME,
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/snapshot': {
		'member-added': SAME,
		'member-removed': 'live/snapshot | {"members":["P","B","C"]} | []',
		'child-toggled': `live/pending-child | {"pending":{"kind":"child","snapshot":["a","b"]}} | ${propose('["a","b"]', '"click"')}`,
		'child-toggled/off': `live/pending-child | {"pending":{"kind":"child","snapshot":[]}} | ${propose('[]', '"click"')}`,
		'parent-toggled': `live/pending-parent | {"pending":{"kind":"parent","cycle":"on","snapshot":["a"]}} | ${propose('["a","b"]', '"click"')}`,
		'parent-toggled/none': `live/pending-parent | {"pending":{"kind":"parent","cycle":"on","snapshot":["a"]}} | ${propose('["a","b"]', 'null')}`,
		'change-settled': SAME,
		'proposal-closed': SAME,
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/on': {
		'member-added': SAME,
		'member-removed': 'live/on | {"members":["P","B","C"]} | []',
		'child-toggled': `live/pending-child | {"pending":{"kind":"child","snapshot":["a","b"]}} | ${propose('["a","b"]', '"click"')}`,
		'child-toggled/off': `live/pending-child | {"pending":{"kind":"child","snapshot":[]}} | ${propose('[]', '"click"')}`,
		'parent-toggled': `live/pending-parent | {"pending":{"kind":"parent","cycle":"off","snapshot":["a"]}} | ${propose('[]', '"click"')}`,
		'parent-toggled/none': `live/pending-parent | {"pending":{"kind":"parent","cycle":"off","snapshot":["a"]}} | ${propose('[]', 'null')}`,
		'change-settled': SAME,
		'proposal-closed': SAME,
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/off': {
		'member-added': SAME,
		'member-removed': 'live/off | {"members":["P","B","C"]} | []',
		'child-toggled': `live/pending-child | {"pending":{"kind":"child","snapshot":["a","b"]}} | ${propose('["a","b"]', '"click"')}`,
		'child-toggled/off': `live/pending-child | {"pending":{"kind":"child","snapshot":[]}} | ${propose('[]', '"click"')}`,
		'parent-toggled': `live/pending-parent | {"pending":{"kind":"parent","cycle":"mixed","snapshot":["a"]}} | ${propose('["a"]', '"click"')}`,
		'parent-toggled/none': `live/pending-parent | {"pending":{"kind":"parent","cycle":"mixed","snapshot":["a"]}} | ${propose('["a"]', 'null')}`,
		'change-settled': SAME,
		'proposal-closed': SAME,
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/pending-parent': {
		'member-added': SAME,
		'member-removed': 'live/pending-parent | {"members":["P","B","C"]} | []',
		'child-toggled': `live/pending-child | {"pending":{"kind":"child","snapshot":["a","b"]}} | ${propose('["a","b"]', '"click"')}`,
		'child-toggled/off': `live/pending-child | {"pending":{"kind":"child","snapshot":[]}} | ${propose('[]', '"click"')}`,
		'parent-toggled': `same | ${propose('["a","b"]', '"click"')}`,
		'parent-toggled/none': `live/snapshot | {"snapshot":{"kind":"set","value":[]},"pending":{"kind":"none"}} | ${propose('["a","b"]', 'null')}`,
		'change-settled': 'live/on | {"cycle":"on","snapshot":{"kind":"set","value":["a"]},"pending":{"kind":"none"}} | []',
		'proposal-closed': 'live | {"pending":{"kind":"none"}} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'live/pending-child': {
		'member-added': SAME,
		'member-removed': 'live/pending-child | {"members":["P","B","C"]} | []',
		'child-toggled': `same | ${propose('["a","b"]', '"click"')}`,
		'child-toggled/off': `live/pending-child | {"pending":{"kind":"child","snapshot":[]}} | ${propose('[]', '"click"')}`,
		'parent-toggled': `live/pending-parent | {"pending":{"kind":"parent","cycle":"off","snapshot":["a"]}} | ${propose('[]', '"click"')}`,
		'parent-toggled/none': `live/on | {"snapshot":{"kind":"set","value":[]},"pending":{"kind":"none"}} | ${propose('["a","b"]', 'null')}`,
		'change-settled':
			'live/snapshot | {"cycle":"mixed","snapshot":{"kind":"set","value":["a","b"]},"pending":{"kind":"none"}} | []',
		'proposal-closed': 'live/on | {"pending":{"kind":"none"}} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'member-added': SAME,
		'member-removed': SAME,
		'child-toggled': SAME,
		'child-toggled/off': SAME,
		'parent-toggled': SAME,
		'parent-toggled/none': SAME,
		'change-settled': SAME,
		'proposal-closed': SAME,
		destroyed: SAME,
	},
};

function rowOf(state: State): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			if (state.pending.kind !== 'none') return `live/pending-${state.pending.kind}`;
			if (state.cycle !== 'mixed') return `live/${state.cycle}`;
			return state.snapshot.kind === 'set' ? 'live/snapshot' : 'live';
		}
	}
}

function changes(before: State, after: State): Record<string, unknown> {
	if (before.kind !== after.kind) return { ...after };
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

function outcomeOf(row: Row, column: ColumnName): string {
	const before: State = starts[row];
	const sent: Column = columns[column];
	const step = nextBrnCheckboxGroupState(before, sent.event, contextOf(sent.value));
	const commandList = JSON.stringify(step.commands);
	if (JSON.stringify(step.state) === JSON.stringify(before)) return `same | ${commandList}`;
	return [rowOf(step.state), JSON.stringify(changes(before, step.state)), commandList].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('checkbox group transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	it('adds a member once and starts empty', () => {
		const start = brnInitialCheckboxGroupState<Member>();
		const added = nextBrnCheckboxGroupState(start, { type: 'member-added', member: 'A' }, contextOf([]));
		expect(brnCheckboxGroupMembers(added.state)).toEqual(['A']);
		expect(brnCheckboxGroupMembers({ kind: 'destroyed' })).toEqual([]);
	});

	it('a parent press with every enabled value on turns the group off, keeping what is disabled and on', () => {
		const step = nextBrnCheckboxGroupState(
			starts.live,
			{ type: 'parent-toggled', cause: null },
			contextOf(['a', 'b', 'c']),
		);
		expect(step.commands).toEqual([{ type: 'propose-change', value: ['c'], cause: null }]);
	});

	describe('views', () => {
		it('derives the parent state from the value and all values', () => {
			expect(brnCheckboxGroupParent([], ['a', 'b'])).toEqual({ checked: false, mixed: false });
			expect(brnCheckboxGroupParent(['a'], ['a', 'b'])).toEqual({ checked: false, mixed: true });
			expect(brnCheckboxGroupParent(['a', 'b'], ['a', 'b'])).toEqual({ checked: true, mixed: false });
		});

		it('lists the disabled values, the last member of a value deciding', () => {
			const all = Object.values(facts);
			expect(brnCheckboxGroupDisabledValues(all)).toEqual(['c']);
			expect(brnCheckboxGroupDisabledValues([...all, { ...facts.C, disabled: false }])).toEqual([]);
		});

		it('names the children in the order of all values', () => {
			const all = Object.values(facts);
			expect(brnCheckboxGroupControls(['c', 'a', 'constructor'], all)).toBe('id-c id-a');
			expect(brnCheckboxGroupControls([], all)).toBeNull();
		});

		it('marks what is true', () => {
			const none = { disabled: false, touched: false, dirty: false, filled: false, focused: false, invalid: false };
			expect(brnCheckboxGroupMarks(none)).toEqual({
				disabled: null,
				touched: null,
				dirty: null,
				filled: null,
				focused: null,
				invalid: null,
			});
			expect(brnCheckboxGroupMarks({ ...none, disabled: true, filled: true })).toMatchObject({
				disabled: '',
				filled: '',
			});
		});
	});

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('checkbox-next/src/lib/model/brn-checkbox-group-model.ts');
			stateKinds = declared(source, 'BrnCheckboxGroupState', 'kind');
			eventTypes = declared(source, 'BrnCheckboxGroupEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
