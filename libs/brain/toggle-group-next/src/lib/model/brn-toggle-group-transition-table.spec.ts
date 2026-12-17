import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnToggleGroupContext, BrnToggleGroupEvent, BrnToggleGroupState } from './brn-toggle-group-model';
import { nextBrnToggleGroupState } from './brn-toggle-group-update';

type Context = BrnToggleGroupContext<string>;

const equal = (a: string, b: string): boolean => a === b;
const NONE: Context = { value: [], valueInitialised: false, disabled: false, equal };
const DISABLED: Context = { ...NONE, disabled: true };
const ONE: Context = { value: ['one'], valueInitialised: true, disabled: false, equal };
const BOTH: Context = { value: ['one', 'two'], valueInitialised: true, disabled: false, equal };

interface Column {
	readonly event: BrnToggleGroupEvent<string, string, string>;
	readonly context: Context;
}

const MEMBER = 'a';
const OTHER_MEMBER = 'b';

const LIVE: Extract<BrnToggleGroupState<string>, { readonly kind: 'live' }> = {
	kind: 'live',
	multiple: false,
	nullable: true,
	warned: false,
	members: [],
};

const starts = {
	live: LIVE,
	'live/multiple': { ...LIVE, multiple: true },
	'live/fixed': { ...LIVE, nullable: false },
	'live/multiple/fixed': { ...LIVE, multiple: true, nullable: false },
	'live/warned': { ...LIVE, warned: true },
	'live/members': { ...LIVE, members: [MEMBER] },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnToggleGroupState<string>>;

const press = (value: string): Column['event'] => ({
	type: 'item-toggled',
	value,
	pressed: true,
	cause: 'click',
	settle: null,
});
const release = (value: string): Column['event'] => ({
	type: 'item-toggled',
	value,
	pressed: false,
	cause: 'key',
	settle: null,
});

const columns = {
	'member-added': { event: { type: 'member-added', member: OTHER_MEMBER }, context: NONE },
	'member-added/known': { event: { type: 'member-added', member: MEMBER }, context: NONE },
	'member-added/disabled': { event: { type: 'member-added', member: OTHER_MEMBER }, context: DISABLED },
	'member-removed': { event: { type: 'member-removed', member: MEMBER }, context: NONE },
	'disabled-changed': { event: { type: 'disabled-changed', disabled: true }, context: DISABLED },
	'disabled-changed/off': { event: { type: 'disabled-changed', disabled: false }, context: NONE },
	'multiple-input-changed': { event: { type: 'multiple-input-changed', multiple: true }, context: NONE },
	'multiple-input-changed/off': { event: { type: 'multiple-input-changed', multiple: false }, context: NONE },
	'nullable-input-changed': { event: { type: 'nullable-input-changed', nullable: true }, context: NONE },
	'nullable-input-changed/off': { event: { type: 'nullable-input-changed', nullable: false }, context: NONE },
	'item-toggled': { event: press('one'), context: NONE },
	'item-toggled/second': { event: press('two'), context: ONE },
	'item-toggled/already-pressed': { event: press('one'), context: ONE },
	'item-toggled/release-only': { event: release('one'), context: ONE },
	'item-toggled/release-one-of-two': { event: release('one'), context: BOTH },
	'item-toggled/already-released': { event: release('two'), context: ONE },
	'valueless-item-added': { event: { type: 'valueless-item-added' }, context: ONE },
	'valueless-item-added/no-group-value': { event: { type: 'valueless-item-added' }, context: NONE },
	destroyed: { event: { type: 'destroyed' }, context: NONE },
} satisfies Record<string, Column>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const PRESS_ONE = '[{"type":"propose-value","value":["one"],"cause":"click","settle":null}]';
const PRESS_TWO_ALONE = '[{"type":"propose-value","value":["two"],"cause":"click","settle":null}]';
const PRESS_TWO_TOO = '[{"type":"propose-value","value":["one","two"],"cause":"click","settle":null}]';
const RELEASE_ALL = '[{"type":"propose-value","value":[],"cause":"key","settle":null}]';
const RELEASE_TO_TWO = '[{"type":"propose-value","value":["two"],"cause":"key","settle":null}]';
const WARN = '[{"type":"warn-valueless-item"}]';
const TELL_OTHER = '[{"type":"notify-members-disabled","members":["b"],"disabled":true}]';
const TELL_DISABLED = '[{"type":"notify-members-disabled","members":["a"],"disabled":true}]';
const TELL_ENABLED = '[{"type":"notify-members-disabled","members":["a"],"disabled":false}]';

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'member-added': 'live/members | accepted | []',
		'member-added/known': 'live/members | accepted | []',
		'member-added/disabled': `live/members | accepted | ${TELL_OTHER}`,
		'member-removed': 'live | ignored | []',
		'disabled-changed': 'live | ignored | []',
		'disabled-changed/off': 'live | ignored | []',
		'multiple-input-changed': 'live/multiple | accepted | []',
		'multiple-input-changed/off': 'live | ignored | []',
		'nullable-input-changed': 'live | ignored | []',
		'nullable-input-changed/off': 'live/fixed | accepted | []',
		'item-toggled': `live | proposed | ${PRESS_ONE}`,
		'item-toggled/second': `live | proposed | ${PRESS_TWO_ALONE}`,
		'item-toggled/already-pressed': 'live | ignored | []',
		'item-toggled/release-only': `live | proposed | ${RELEASE_ALL}`,
		'item-toggled/release-one-of-two': `live | proposed | ${RELEASE_ALL}`,
		'item-toggled/already-released': 'live | ignored | []',
		'valueless-item-added': `live/warned | accepted | ${WARN}`,
		'valueless-item-added/no-group-value': 'live | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/multiple': {
		'member-added': 'live/multiple/members | accepted | []',
		'member-added/known': 'live/multiple/members | accepted | []',
		'member-added/disabled': `live/multiple/members | accepted | ${TELL_OTHER}`,
		'member-removed': 'live/multiple | ignored | []',
		'disabled-changed': 'live/multiple | ignored | []',
		'disabled-changed/off': 'live/multiple | ignored | []',
		'multiple-input-changed': 'live/multiple | ignored | []',
		'multiple-input-changed/off': 'live | accepted | []',
		'nullable-input-changed': 'live/multiple | ignored | []',
		'nullable-input-changed/off': 'live/multiple/fixed | accepted | []',
		'item-toggled': `live/multiple | proposed | ${PRESS_ONE}`,
		'item-toggled/second': `live/multiple | proposed | ${PRESS_TWO_TOO}`,
		'item-toggled/already-pressed': 'live/multiple | ignored | []',
		'item-toggled/release-only': `live/multiple | proposed | ${RELEASE_ALL}`,
		'item-toggled/release-one-of-two': `live/multiple | proposed | ${RELEASE_TO_TWO}`,
		'item-toggled/already-released': 'live/multiple | ignored | []',
		'valueless-item-added': `live/multiple/warned | accepted | ${WARN}`,
		'valueless-item-added/no-group-value': 'live/multiple | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/fixed': {
		'member-added': 'live/fixed/members | accepted | []',
		'member-added/known': 'live/fixed/members | accepted | []',
		'member-added/disabled': `live/fixed/members | accepted | ${TELL_OTHER}`,
		'member-removed': 'live/fixed | ignored | []',
		'disabled-changed': 'live/fixed | ignored | []',
		'disabled-changed/off': 'live/fixed | ignored | []',
		'multiple-input-changed': 'live/multiple/fixed | accepted | []',
		'multiple-input-changed/off': 'live/fixed | ignored | []',
		'nullable-input-changed': 'live | accepted | []',
		'nullable-input-changed/off': 'live/fixed | ignored | []',
		'item-toggled': `live/fixed | proposed | ${PRESS_ONE}`,
		'item-toggled/second': `live/fixed | proposed | ${PRESS_TWO_ALONE}`,
		'item-toggled/already-pressed': 'live/fixed | ignored | []',
		'item-toggled/release-only': 'live/fixed | blocked | []',
		'item-toggled/release-one-of-two': 'live/fixed | blocked | []',
		'item-toggled/already-released': 'live/fixed | ignored | []',
		'valueless-item-added': `live/fixed/warned | accepted | ${WARN}`,
		'valueless-item-added/no-group-value': 'live/fixed | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/multiple/fixed': {
		'member-added': 'live/multiple/fixed/members | accepted | []',
		'member-added/known': 'live/multiple/fixed/members | accepted | []',
		'member-added/disabled': `live/multiple/fixed/members | accepted | ${TELL_OTHER}`,
		'member-removed': 'live/multiple/fixed | ignored | []',
		'disabled-changed': 'live/multiple/fixed | ignored | []',
		'disabled-changed/off': 'live/multiple/fixed | ignored | []',
		'multiple-input-changed': 'live/multiple/fixed | ignored | []',
		'multiple-input-changed/off': 'live/fixed | accepted | []',
		'nullable-input-changed': 'live/multiple | accepted | []',
		'nullable-input-changed/off': 'live/multiple/fixed | ignored | []',
		'item-toggled': `live/multiple/fixed | proposed | ${PRESS_ONE}`,
		'item-toggled/second': `live/multiple/fixed | proposed | ${PRESS_TWO_TOO}`,
		'item-toggled/already-pressed': 'live/multiple/fixed | ignored | []',
		'item-toggled/release-only': 'live/multiple/fixed | blocked | []',
		'item-toggled/release-one-of-two': `live/multiple/fixed | proposed | ${RELEASE_TO_TWO}`,
		'item-toggled/already-released': 'live/multiple/fixed | ignored | []',
		'valueless-item-added': `live/multiple/fixed/warned | accepted | ${WARN}`,
		'valueless-item-added/no-group-value': 'live/multiple/fixed | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/warned': {
		'member-added': 'live/warned/members | accepted | []',
		'member-added/known': 'live/warned/members | accepted | []',
		'member-added/disabled': `live/warned/members | accepted | ${TELL_OTHER}`,
		'member-removed': 'live/warned | ignored | []',
		'disabled-changed': 'live/warned | ignored | []',
		'disabled-changed/off': 'live/warned | ignored | []',
		'multiple-input-changed': 'live/multiple/warned | accepted | []',
		'multiple-input-changed/off': 'live/warned | ignored | []',
		'nullable-input-changed': 'live/warned | ignored | []',
		'nullable-input-changed/off': 'live/fixed/warned | accepted | []',
		'item-toggled': `live/warned | proposed | ${PRESS_ONE}`,
		'item-toggled/second': `live/warned | proposed | ${PRESS_TWO_ALONE}`,
		'item-toggled/already-pressed': 'live/warned | ignored | []',
		'item-toggled/release-only': `live/warned | proposed | ${RELEASE_ALL}`,
		'item-toggled/release-one-of-two': `live/warned | proposed | ${RELEASE_ALL}`,
		'item-toggled/already-released': 'live/warned | ignored | []',
		'valueless-item-added': 'live/warned | ignored | []',
		'valueless-item-added/no-group-value': 'live/warned | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/members': {
		'member-added': 'live/members | accepted | []',
		'member-added/known': 'live/members | ignored | []',
		'member-added/disabled': `live/members | accepted | ${TELL_OTHER}`,
		'member-removed': 'live | accepted | []',
		'disabled-changed': `live/members | accepted | ${TELL_DISABLED}`,
		'disabled-changed/off': `live/members | accepted | ${TELL_ENABLED}`,
		'multiple-input-changed': 'live/multiple/members | accepted | []',
		'multiple-input-changed/off': 'live/members | ignored | []',
		'nullable-input-changed': 'live/members | ignored | []',
		'nullable-input-changed/off': 'live/fixed/members | accepted | []',
		'item-toggled': `live/members | proposed | ${PRESS_ONE}`,
		'item-toggled/second': `live/members | proposed | ${PRESS_TWO_ALONE}`,
		'item-toggled/already-pressed': 'live/members | ignored | []',
		'item-toggled/release-only': `live/members | proposed | ${RELEASE_ALL}`,
		'item-toggled/release-one-of-two': `live/members | proposed | ${RELEASE_ALL}`,
		'item-toggled/already-released': 'live/members | ignored | []',
		'valueless-item-added': `live/warned/members | accepted | ${WARN}`,
		'valueless-item-added/no-group-value': 'live/members | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		'member-added': 'destroyed | ignored | []',
		'member-added/known': 'destroyed | ignored | []',
		'member-added/disabled': 'destroyed | ignored | []',
		'member-removed': 'destroyed | ignored | []',
		'disabled-changed': 'destroyed | ignored | []',
		'disabled-changed/off': 'destroyed | ignored | []',
		'multiple-input-changed': 'destroyed | ignored | []',
		'multiple-input-changed/off': 'destroyed | ignored | []',
		'nullable-input-changed': 'destroyed | ignored | []',
		'nullable-input-changed/off': 'destroyed | ignored | []',
		'item-toggled': 'destroyed | ignored | []',
		'item-toggled/second': 'destroyed | ignored | []',
		'item-toggled/already-pressed': 'destroyed | ignored | []',
		'item-toggled/release-only': 'destroyed | ignored | []',
		'item-toggled/release-one-of-two': 'destroyed | ignored | []',
		'item-toggled/already-released': 'destroyed | ignored | []',
		'valueless-item-added': 'destroyed | ignored | []',
		'valueless-item-added/no-group-value': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function rowOf(state: BrnToggleGroupState<string>): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			return [
				'live',
				...(state.multiple ? ['multiple'] : []),
				...(state.nullable ? [] : ['fixed']),
				...(state.warned ? ['warned'] : []),
				...(state.members.length > 0 ? ['members'] : []),
			].join('/');
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const sent: Column = columns[column];
	const step = nextBrnToggleGroupState(starts[row], sent.event, sent.context);
	return [rowOf(step.state), step.result.decision, JSON.stringify(step.commands)].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-toggle-group-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('toggle group transition table', () => {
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
			const source = await commands.readFile('toggle-group-next/src/lib/model/brn-toggle-group-model.ts');
			stateKinds = declared(source, 'BrnToggleGroupState', 'kind');
			eventTypes = declared(source, 'BrnToggleGroupEvent', 'type');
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

	describe('an item that asked to be told', () => {
		const settle = (): void => undefined;

		test('hears no at once when the group refuses or ignores its change', () => {
			const ignored = nextBrnToggleGroupState(
				starts.live,
				{ type: 'item-toggled', value: 'one', pressed: true, cause: 'key', settle },
				ONE,
			);
			expect(ignored.commands).toEqual([{ type: 'settle-item', settle }]);
			const blocked = nextBrnToggleGroupState(
				starts['live/fixed'],
				{ type: 'item-toggled', value: 'one', pressed: false, cause: 'key', settle },
				ONE,
			);
			expect(blocked.commands).toEqual([{ type: 'settle-item', settle }]);
		});

		test('hears no from a group that was destroyed', () => {
			const step = nextBrnToggleGroupState<string, string, string>(
				starts.destroyed,
				{ type: 'item-toggled', value: 'one', pressed: true, cause: 'key', settle },
				NONE,
			);
			expect(step.commands).toEqual([{ type: 'settle-item', settle }]);
		});

		test('is carried along with the value the group proposes', () => {
			const step = nextBrnToggleGroupState(
				starts.live,
				{ type: 'item-toggled', value: 'one', pressed: true, cause: 'key', settle },
				NONE,
			);
			expect(step.commands).toEqual([{ type: 'propose-value', value: ['one'], cause: 'key', settle }]);
		});
	});

	describe('a value compared by its own rule', () => {
		const byId: BrnToggleGroupContext<{ id: number }> = {
			value: [{ id: 1 }],
			valueInitialised: true,
			disabled: false,
			equal: (a, b) => a.id === b.id,
		};

		test('pressing another instance of a held value changes nothing', () => {
			const step = nextBrnToggleGroupState(
				starts['live/multiple'],
				{ type: 'item-toggled', value: { id: 1 }, pressed: true, cause: 'key', settle: null },
				byId,
			);
			expect(step.result.decision).toBe('ignored');
		});

		test('releasing another instance of a held value removes it', () => {
			const step = nextBrnToggleGroupState(
				starts['live/multiple'],
				{ type: 'item-toggled', value: { id: 1 }, pressed: false, cause: 'key', settle: null },
				byId,
			);
			expect(step.commands).toEqual([{ type: 'propose-value', value: [], cause: 'key', settle: null }]);
		});
	});
});
