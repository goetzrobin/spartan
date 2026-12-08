import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnCheckboxContext, BrnCheckboxEvent, BrnCheckboxState } from './brn-checkbox-model';
import { nextBrnCheckboxState } from './brn-checkbox-steps';

const OFF: BrnCheckboxContext = { checked: false };
const ON: BrnCheckboxContext = { checked: true };

interface Column {
	readonly event: BrnCheckboxEvent<string>;
	readonly context: BrnCheckboxContext;
}

const starts = {
	live: { kind: 'live', enterKey: 'idle' },
	'live/enter-armed': { kind: 'live', enterKey: 'armed' },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnCheckboxState>;

const columns = {
	pressed: { event: { type: 'pressed', cause: 'click' }, context: OFF },
	'pressed/checked': { event: { type: 'pressed', cause: 'click' }, context: ON },
	'native-input-clicked': { event: { type: 'native-input-clicked', cause: 'input' }, context: OFF },
	'native-input-clicked/checked': { event: { type: 'native-input-clicked', cause: 'input' }, context: ON },
	'toggle-requested': { event: { type: 'toggle-requested' }, context: OFF },
	'toggle-requested/checked': { event: { type: 'toggle-requested' }, context: ON },
	'enter-key-pressed': { event: { type: 'enter-key-pressed' }, context: OFF },
	'enter-key-released': { event: { type: 'enter-key-released' }, context: OFF },
	'native-input-focused': { event: { type: 'native-input-focused' }, context: OFF },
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
		'enter-key-pressed': 'live/enter-armed | accepted | []',
		'enter-key-released': 'live | ignored | []',
		'native-input-focused': 'live | accepted | [{"type":"focus-button"}]',
		destroyed: 'destroyed | accepted | []',
	},
	'live/enter-armed': {
		pressed: 'live | submitted | [{"type":"submit-form"}]',
		'pressed/checked': 'live | submitted | [{"type":"submit-form"}]',
		'native-input-clicked': 'live/enter-armed | proposed | [{"type":"propose-change","checked":true,"cause":"input"}]',
		'native-input-clicked/checked':
			'live/enter-armed | proposed | [{"type":"propose-change","checked":false,"cause":"input"}]',
		'toggle-requested': 'live/enter-armed | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'toggle-requested/checked':
			'live/enter-armed | proposed | [{"type":"propose-change","checked":false,"cause":null}]',
		'enter-key-pressed': 'live/enter-armed | ignored | []',
		'enter-key-released': 'live | accepted | []',
		'native-input-focused': 'live/enter-armed | accepted | [{"type":"focus-button"}]',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		pressed: 'destroyed | ignored | []',
		'pressed/checked': 'destroyed | ignored | []',
		'native-input-clicked': 'destroyed | ignored | []',
		'native-input-clicked/checked': 'destroyed | ignored | []',
		'toggle-requested': 'destroyed | ignored | []',
		'toggle-requested/checked': 'destroyed | ignored | []',
		'enter-key-pressed': 'destroyed | ignored | []',
		'enter-key-released': 'destroyed | ignored | []',
		'native-input-focused': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function rowOf(state: BrnCheckboxState): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			return state.enterKey === 'armed' ? 'live/enter-armed' : 'live';
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const sent: Column = columns[column];
	const step = nextBrnCheckboxState(starts[row], sent.event, sent.context);
	return [rowOf(step.state), step.result.decision, JSON.stringify(step.commands)].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-checkbox-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('checkbox transition table', () => {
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
			const source = await commands.readFile('checkbox-next/src/lib/model/brn-checkbox-model.ts');
			stateKinds = declared(source, 'BrnCheckboxState', 'kind');
			eventTypes = declared(source, 'BrnCheckboxEvent', 'type');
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
