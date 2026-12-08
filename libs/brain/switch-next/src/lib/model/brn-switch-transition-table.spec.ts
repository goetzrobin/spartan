import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnSwitchContext, BrnSwitchEvent, BrnSwitchState } from './brn-switch-model';
import { nextBrnSwitchState } from './brn-switch-steps';

const OFF: BrnSwitchContext = { checked: false, toggleOnEnter: true };
const ON: BrnSwitchContext = { checked: true, toggleOnEnter: true };
const ENTER_OFF: BrnSwitchContext = { checked: false, toggleOnEnter: false };

interface Column {
	readonly event: BrnSwitchEvent<string>;
	readonly context: BrnSwitchContext;
}

const starts = {
	live: { kind: 'live' },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnSwitchState>;

const columns = {
	pressed: { event: { type: 'pressed', cause: 'click' }, context: OFF },
	'pressed/checked': { event: { type: 'pressed', cause: 'click' }, context: ON },
	'native-input-clicked': { event: { type: 'native-input-clicked', cause: 'input' }, context: OFF },
	'native-input-clicked/checked': { event: { type: 'native-input-clicked', cause: 'input' }, context: ON },
	'toggle-requested': { event: { type: 'toggle-requested' }, context: OFF },
	'toggle-requested/checked': { event: { type: 'toggle-requested' }, context: ON },
	'enter-key-pressed': { event: { type: 'enter-key-pressed' }, context: OFF },
	'enter-key-pressed/no-toggle-on-enter': { event: { type: 'enter-key-pressed' }, context: ENTER_OFF },
	destroyed: { event: { type: 'destroyed' }, context: OFF },
} satisfies Record<string, Column>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		pressed: 'live | {"decision":"proposed"} | [{"type":"propose-change","checked":true,"cause":"click"}]',
		'pressed/checked': 'live | {"decision":"proposed"} | [{"type":"propose-change","checked":false,"cause":"click"}]',
		'native-input-clicked':
			'live | {"decision":"proposed"} | [{"type":"propose-change","checked":true,"cause":"input"}]',
		'native-input-clicked/checked':
			'live | {"decision":"proposed"} | [{"type":"propose-change","checked":false,"cause":"input"}]',
		'toggle-requested': 'live | {"decision":"proposed"} | [{"type":"propose-change","checked":true,"cause":null}]',
		'toggle-requested/checked':
			'live | {"decision":"proposed"} | [{"type":"propose-change","checked":false,"cause":null}]',
		'enter-key-pressed': 'live | {"decision":"ignored"} | []',
		'enter-key-pressed/no-toggle-on-enter': 'live | {"decision":"blocked"} | []',
		destroyed: 'destroyed | {"decision":"ignored"} | []',
	},
	destroyed: {
		pressed: 'destroyed | {"decision":"ignored"} | []',
		'pressed/checked': 'destroyed | {"decision":"ignored"} | []',
		'native-input-clicked': 'destroyed | {"decision":"ignored"} | []',
		'native-input-clicked/checked': 'destroyed | {"decision":"ignored"} | []',
		'toggle-requested': 'destroyed | {"decision":"ignored"} | []',
		'toggle-requested/checked': 'destroyed | {"decision":"ignored"} | []',
		'enter-key-pressed': 'destroyed | {"decision":"ignored"} | []',
		'enter-key-pressed/no-toggle-on-enter': 'destroyed | {"decision":"ignored"} | []',
		destroyed: 'destroyed | {"decision":"ignored"} | []',
	},
};

function outcomeOf(row: Row, column: ColumnName): string {
	const sent: Column = columns[column];
	const step = nextBrnSwitchState(starts[row], sent.event, sent.context);
	return [step.state.kind, JSON.stringify(step.result), JSON.stringify(step.commands)].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-switch-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('switch transition table', () => {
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
			const source = await commands.readFile('switch-next/src/lib/model/brn-switch-model.ts');
			stateKinds = declared(source, 'BrnSwitchState', 'kind');
			eventTypes = declared(source, 'BrnSwitchEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect(Object.keys(table).sort()).toEqual(stateKinds);
			expect(Object.entries(starts).map(([row, state]) => [row, state.kind])).toEqual(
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
