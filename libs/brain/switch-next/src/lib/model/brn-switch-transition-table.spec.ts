import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnSwitchContext, BrnSwitchEvent, BrnSwitchState } from './brn-switch-model';
import { nextBrnSwitchState } from './brn-switch-steps';

const OFF: BrnSwitchContext = { checked: false };
const ON: BrnSwitchContext = { checked: true };

interface Column {
	readonly event: BrnSwitchEvent<string>;
	readonly context: BrnSwitchContext;
}

const starts = {
	live: { kind: 'live', toggleOnEnter: true },
	'live/no-toggle-on-enter': { kind: 'live', toggleOnEnter: false },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnSwitchState>;

const columns = {
	pressed: { event: { type: 'pressed', cause: 'click' }, context: OFF },
	'pressed/checked': { event: { type: 'pressed', cause: 'click' }, context: ON },
	'native-input-clicked': { event: { type: 'native-input-clicked', cause: 'input' }, context: OFF },
	'native-input-clicked/checked': { event: { type: 'native-input-clicked', cause: 'input' }, context: ON },
	'toggle-requested': { event: { type: 'toggle-requested', checked: false }, context: OFF },
	'toggle-requested/checked': { event: { type: 'toggle-requested', checked: true }, context: ON },
	'toggle-requested/seen-before-the-change': { event: { type: 'toggle-requested', checked: false }, context: ON },
	'enter-key-pressed': { event: { type: 'enter-key-pressed' }, context: OFF },
	'native-input-focused': { event: { type: 'native-input-focused' }, context: OFF },
	'toggle-on-enter-input-changed': {
		event: { type: 'toggle-on-enter-input-changed', toggleOnEnter: true },
		context: OFF,
	},
	'toggle-on-enter-input-changed/off': {
		event: { type: 'toggle-on-enter-input-changed', toggleOnEnter: false },
		context: OFF,
	},
	destroyed: { event: { type: 'destroyed' }, context: OFF },
} satisfies Record<string, Column>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		pressed: 'live | proposed | [{"type":"propose-change","checked":true,"cause":"click"}]',
		'pressed/checked': 'live | proposed | [{"type":"propose-change","checked":false,"cause":"click"}]',
		'native-input-clicked': 'live | proposed | [{"type":"propose-change","checked":true,"cause":"input"}]',
		'native-input-clicked/checked': 'live | proposed | [{"type":"propose-change","checked":false,"cause":"input"}]',
		'toggle-requested': 'live | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'toggle-requested/checked': 'live | proposed | [{"type":"propose-change","checked":false,"cause":null}]',
		'toggle-requested/seen-before-the-change':
			'live | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'enter-key-pressed': 'live | ignored | []',
		'native-input-focused': 'live | accepted | [{"type":"focus-button"}]',
		'toggle-on-enter-input-changed': 'live | ignored | []',
		'toggle-on-enter-input-changed/off': 'live/no-toggle-on-enter | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/no-toggle-on-enter': {
		pressed: 'live/no-toggle-on-enter | proposed | [{"type":"propose-change","checked":true,"cause":"click"}]',
		'pressed/checked':
			'live/no-toggle-on-enter | proposed | [{"type":"propose-change","checked":false,"cause":"click"}]',
		'native-input-clicked':
			'live/no-toggle-on-enter | proposed | [{"type":"propose-change","checked":true,"cause":"input"}]',
		'native-input-clicked/checked':
			'live/no-toggle-on-enter | proposed | [{"type":"propose-change","checked":false,"cause":"input"}]',
		'toggle-requested': 'live/no-toggle-on-enter | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'toggle-requested/checked':
			'live/no-toggle-on-enter | proposed | [{"type":"propose-change","checked":false,"cause":null}]',
		'toggle-requested/seen-before-the-change':
			'live/no-toggle-on-enter | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'enter-key-pressed': 'live/no-toggle-on-enter | blocked | []',
		'native-input-focused': 'live/no-toggle-on-enter | accepted | [{"type":"focus-button"}]',
		'toggle-on-enter-input-changed': 'live | accepted | []',
		'toggle-on-enter-input-changed/off': 'live/no-toggle-on-enter | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		pressed: 'destroyed | ignored | []',
		'pressed/checked': 'destroyed | ignored | []',
		'native-input-clicked': 'destroyed | ignored | []',
		'native-input-clicked/checked': 'destroyed | ignored | []',
		'toggle-requested': 'destroyed | ignored | []',
		'toggle-requested/checked': 'destroyed | ignored | []',
		'toggle-requested/seen-before-the-change': 'destroyed | ignored | []',
		'enter-key-pressed': 'destroyed | ignored | []',
		'native-input-focused': 'destroyed | ignored | []',
		'toggle-on-enter-input-changed': 'destroyed | ignored | []',
		'toggle-on-enter-input-changed/off': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function rowOf(state: BrnSwitchState): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			return state.toggleOnEnter ? 'live' : 'live/no-toggle-on-enter';
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const sent: Column = columns[column];
	const step = nextBrnSwitchState(starts[row], sent.event, sent.context);
	return [rowOf(step.state), step.result.decision, JSON.stringify(step.commands)].join(' | ');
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
