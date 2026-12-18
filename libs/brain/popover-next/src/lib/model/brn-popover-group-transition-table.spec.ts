import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnPopoverGroupEvent, BrnPopoverGroupState } from './brn-popover-group';
import { nextBrnPopoverGroupState } from './brn-popover-group';

type Member = 'A' | 'B';

const starts = {
	empty: { kind: 'empty' },
	held: { kind: 'held', member: 'A' },
} satisfies Record<string, BrnPopoverGroupState<Member>>;

const columns = {
	'member-opened': { type: 'member-opened', member: 'A' },
	'member-opened/sibling': { type: 'member-opened', member: 'B' },
	'member-closed': { type: 'member-closed', member: 'A' },
	'member-closed/sibling': { type: 'member-closed', member: 'B' },
	'member-left': { type: 'member-left', member: 'A' },
	'member-left/sibling': { type: 'member-left', member: 'B' },
} satisfies Record<string, BrnPopoverGroupEvent<Member>>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const HAND_OVER_A = '[{"type":"hand-over","from":"A","reason":"sibling-open"}]';

const table: Record<Row, Record<ColumnName, string>> = {
	empty: {
		'member-opened': 'held A | []',
		'member-opened/sibling': 'held B | []',
		'member-closed': 'empty | []',
		'member-closed/sibling': 'empty | []',
		'member-left': 'empty | []',
		'member-left/sibling': 'empty | []',
	},
	held: {
		'member-opened': 'held A | []',
		'member-opened/sibling': `held B | ${HAND_OVER_A}`,
		'member-closed': 'empty | []',
		'member-closed/sibling': 'held A | []',
		'member-left': 'empty | []',
		'member-left/sibling': 'held A | []',
	},
};

function describeState(state: BrnPopoverGroupState<Member>): string {
	switch (state.kind) {
		case 'empty': {
			return 'empty';
		}
		case 'held': {
			return `held ${state.member}`;
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnPopoverGroupState<Member>(starts[row], columns[column]);
	return [describeState(step.state), JSON.stringify(step.commands)].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-popover-group.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('popover group transition table', () => {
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
			const source = await commands.readFile('popover-next/src/lib/model/brn-popover-group.ts');
			stateKinds = declared(source, 'BrnPopoverGroupState', 'kind');
			eventTypes = declared(source, 'BrnPopoverGroupEvent', 'type');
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
