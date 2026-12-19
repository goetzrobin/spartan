import { brnMs } from '@spartan-ng/brain/core';
import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnPopoverGroupEvent, BrnPopoverGroupState } from './brn-popover-group';
import { brnPopoverGroupOpensAtOnce, nextBrnPopoverGroupState } from './brn-popover-group';

type Member = 'A' | 'B';

const OFF = brnMs(0);
const ON = brnMs(300);

const starts = {
	empty: { kind: 'empty' },
	held: { kind: 'held', member: 'A', cooldown: OFF },
	'held/cooldown': { kind: 'held', member: 'A', cooldown: ON },
	cooling: { kind: 'cooling', exiting: 'A' },
	'cooling/exited': { kind: 'cooling', exiting: null },
} satisfies Record<string, BrnPopoverGroupState<Member>>;

const columns = {
	'member-opened': { type: 'member-opened', member: 'A', cooldown: OFF },
	'member-opened/cooldown': { type: 'member-opened', member: 'A', cooldown: ON },
	'member-opened/sibling': { type: 'member-opened', member: 'B', cooldown: OFF },
	'member-opened/sibling-cooldown': { type: 'member-opened', member: 'B', cooldown: ON },
	'member-closed': { type: 'member-closed', member: 'A', cooldown: OFF },
	'member-closed/cooldown': { type: 'member-closed', member: 'A', cooldown: ON },
	'member-closed/sibling': { type: 'member-closed', member: 'B', cooldown: OFF },
	'member-hidden': { type: 'member-hidden', member: 'A' },
	'member-hidden/sibling': { type: 'member-hidden', member: 'B' },
	'member-left': { type: 'member-left', member: 'A' },
	'member-left/sibling': { type: 'member-left', member: 'B' },
	'window-elapsed': { type: 'window-elapsed' },
} satisfies Record<string, BrnPopoverGroupEvent<Member>>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const HAND_OVER_A = '{"type":"hand-over","from":"A","reason":"sibling-open"}';
const HAND_OVER_B = '{"type":"hand-over","from":"B","reason":"sibling-open"}';
const START = '{"type":"start-timer","timer":"cooldown","ms":300}';
const CANCEL = '{"type":"cancel-timer","timer":"cooldown"}';

const table: Record<Row, Record<ColumnName, string>> = {
	empty: {
		'member-opened': 'held A 0 | []',
		'member-opened/cooldown': 'held A 300 | []',
		'member-opened/sibling': 'held B 0 | []',
		'member-opened/sibling-cooldown': 'held B 300 | []',
		'member-closed': 'empty | []',
		'member-closed/cooldown': 'empty | []',
		'member-closed/sibling': 'empty | []',
		'member-hidden': 'empty | []',
		'member-hidden/sibling': 'empty | []',
		'member-left': 'empty | []',
		'member-left/sibling': 'empty | []',
		'window-elapsed': 'empty | []',
	},
	held: {
		'member-opened': 'held A 0 | []',
		'member-opened/cooldown': 'held A 300 | []',
		'member-opened/sibling': `held B 0 | [${HAND_OVER_A}]`,
		'member-opened/sibling-cooldown': `held B 300 | [${HAND_OVER_A}]`,
		'member-closed': 'empty | []',
		'member-closed/cooldown': `cooling A | [${START}]`,
		'member-closed/sibling': 'held A 0 | []',
		'member-hidden': 'held A 0 | []',
		'member-hidden/sibling': 'held A 0 | []',
		'member-left': 'empty | []',
		'member-left/sibling': 'held A 0 | []',
		'window-elapsed': 'held A 0 | []',
	},
	'held/cooldown': {
		'member-opened': 'held A 0 | []',
		'member-opened/cooldown': 'held A 300 | []',
		'member-opened/sibling': `held B 0 | [${HAND_OVER_A}]`,
		'member-opened/sibling-cooldown': `held B 300 | [${HAND_OVER_A}]`,
		'member-closed': 'empty | []',
		'member-closed/cooldown': `cooling A | [${START}]`,
		'member-closed/sibling': `held A 300 | [${HAND_OVER_B}]`,
		'member-hidden': 'held A 300 | []',
		'member-hidden/sibling': 'held A 300 | []',
		'member-left': 'empty | []',
		'member-left/sibling': 'held A 300 | []',
		'window-elapsed': 'held A 300 | []',
	},
	cooling: {
		'member-opened': `held A 0 | [${CANCEL}]`,
		'member-opened/cooldown': `held A 300 | [${CANCEL}]`,
		'member-opened/sibling': `held B 0 | [${CANCEL}]`,
		'member-opened/sibling-cooldown': `held B 300 | [${CANCEL},${HAND_OVER_A}]`,
		'member-closed': 'cooling A | []',
		'member-closed/cooldown': 'cooling A | []',
		'member-closed/sibling': 'cooling A | []',
		'member-hidden': 'cooling none | []',
		'member-hidden/sibling': 'cooling A | []',
		'member-left': 'cooling none | []',
		'member-left/sibling': 'cooling A | []',
		'window-elapsed': 'empty | []',
	},
	'cooling/exited': {
		'member-opened': `held A 0 | [${CANCEL}]`,
		'member-opened/cooldown': `held A 300 | [${CANCEL}]`,
		'member-opened/sibling': `held B 0 | [${CANCEL}]`,
		'member-opened/sibling-cooldown': `held B 300 | [${CANCEL}]`,
		'member-closed': 'cooling none | []',
		'member-closed/cooldown': 'cooling none | []',
		'member-closed/sibling': 'cooling none | []',
		'member-hidden': 'cooling none | []',
		'member-hidden/sibling': 'cooling none | []',
		'member-left': 'cooling none | []',
		'member-left/sibling': 'cooling none | []',
		'window-elapsed': 'empty | []',
	},
};

function describeState(state: BrnPopoverGroupState<Member>): string {
	switch (state.kind) {
		case 'empty': {
			return 'empty';
		}
		case 'held': {
			return `held ${state.member} ${state.cooldown}`;
		}
		case 'cooling': {
			return `cooling ${state.exiting ?? 'none'}`;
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

function typeOf(name: string): string {
	return name.split('/')[0] ?? name;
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
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			expect(Object.keys(starts)).toEqual(Object.keys(table));
			for (const [row, start] of Object.entries(starts)) expect([row, start.kind]).toEqual([row, typeOf(row)]);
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

describe('a hovered member opens at once', () => {
	const opensAtOnce: Record<Row, readonly [boolean, boolean]> = {
		empty: [false, false],
		held: [false, false],
		'held/cooldown': [false, false],
		cooling: [false, true],
		'cooling/exited': [false, true],
	};
	for (const row of Object.keys(opensAtOnce) as Row[]) {
		test(`${row}: only with its own cooldown, and only while the group cools`, () => {
			expect([brnPopoverGroupOpensAtOnce(starts[row], OFF), brnPopoverGroupOpensAtOnce(starts[row], ON)]).toEqual(
				opensAtOnce[row],
			);
		});
	}
});
