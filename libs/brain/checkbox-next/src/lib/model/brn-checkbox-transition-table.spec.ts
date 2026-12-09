import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnCheckboxContext, BrnCheckboxEvent, BrnCheckboxState } from './brn-checkbox-model';
import { nextBrnCheckboxState } from './brn-checkbox-steps';

const OFF: BrnCheckboxContext = { checked: false };
const ON: BrnCheckboxContext = { checked: true };

type State = BrnCheckboxState<string>;

interface Column {
	readonly event: BrnCheckboxEvent<string, string>;
	readonly context: BrnCheckboxContext;
}

const starts = {
	live: { kind: 'live', enterKey: 'idle', indicators: ['I'] },
	'live/enter-armed': { kind: 'live', enterKey: 'armed', indicators: ['I'] },
	'live/bare': { kind: 'live', enterKey: 'idle', indicators: [] },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, State>;

const columns = {
	pressed: { event: { type: 'pressed', cause: 'click' }, context: OFF },
	'pressed/checked': { event: { type: 'pressed', cause: 'click' }, context: ON },
	'native-input-clicked': { event: { type: 'native-input-clicked', cause: 'input' }, context: OFF },
	'native-input-clicked/checked': { event: { type: 'native-input-clicked', cause: 'input' }, context: ON },
	'toggle-requested': { event: { type: 'toggle-requested', checked: false }, context: OFF },
	'toggle-requested/checked': { event: { type: 'toggle-requested', checked: true }, context: ON },
	'toggle-requested/seen-before-the-change': { event: { type: 'toggle-requested', checked: false }, context: ON },
	'enter-key-pressed': { event: { type: 'enter-key-pressed' }, context: OFF },
	'enter-key-released': { event: { type: 'enter-key-released' }, context: OFF },
	'native-input-focused': { event: { type: 'native-input-focused' }, context: OFF },
	'button-blurred': { event: { type: 'button-blurred' }, context: OFF },
	'indicator-added': { event: { type: 'indicator-added', indicator: 'I' }, context: OFF },
	'indicator-added/other': { event: { type: 'indicator-added', indicator: 'J' }, context: OFF },
	'indicator-removed': { event: { type: 'indicator-removed', indicator: 'I' }, context: OFF },
	'display-changed': { event: { type: 'display-changed' }, context: OFF },
	destroyed: { event: { type: 'destroyed' }, context: OFF },
} satisfies Record<string, Column>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		pressed: 'live [I] | proposed | [{"type":"propose-change","checked":true,"cause":"click"}]',
		'pressed/checked': 'live [I] | proposed | [{"type":"propose-change","checked":false,"cause":"click"}]',
		'native-input-clicked': 'live [I] | proposed | [{"type":"propose-change","checked":true,"cause":"input"}]',
		'native-input-clicked/checked': 'live [I] | proposed | [{"type":"propose-change","checked":false,"cause":"input"}]',
		'toggle-requested': 'live [I] | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'toggle-requested/checked': 'live [I] | proposed | [{"type":"propose-change","checked":false,"cause":null}]',
		'toggle-requested/seen-before-the-change':
			'live [I] | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'enter-key-pressed': 'live/enter-armed [I] | accepted | []',
		'enter-key-released': 'live [I] | ignored | []',
		'native-input-focused': 'live [I] | accepted | [{"type":"focus-button"}]',
		'button-blurred': 'live [I] | ignored | []',
		'indicator-added': 'live [I] | ignored | []',
		'indicator-added/other': 'live [I,J] | accepted | []',
		'indicator-removed': 'live/bare [] | accepted | []',
		'display-changed': 'live [I] | accepted | [{"type":"notify-indicators","indicators":["I"]}]',
		destroyed: 'destroyed | accepted | []',
	},
	'live/enter-armed': {
		pressed: 'live [I] | submitted | [{"type":"submit-form"}]',
		'pressed/checked': 'live [I] | submitted | [{"type":"submit-form"}]',
		'native-input-clicked':
			'live/enter-armed [I] | proposed | [{"type":"propose-change","checked":true,"cause":"input"}]',
		'native-input-clicked/checked':
			'live/enter-armed [I] | proposed | [{"type":"propose-change","checked":false,"cause":"input"}]',
		'toggle-requested': 'live/enter-armed [I] | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'toggle-requested/checked':
			'live/enter-armed [I] | proposed | [{"type":"propose-change","checked":false,"cause":null}]',
		'toggle-requested/seen-before-the-change':
			'live/enter-armed [I] | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'enter-key-pressed': 'live/enter-armed [I] | ignored | []',
		'enter-key-released': 'live [I] | accepted | []',
		'native-input-focused': 'live/enter-armed [I] | accepted | [{"type":"focus-button"}]',
		'button-blurred': 'live [I] | accepted | []',
		'indicator-added': 'live/enter-armed [I] | ignored | []',
		'indicator-added/other': 'live/enter-armed [I,J] | accepted | []',
		'indicator-removed': 'live/enter-armed [] | accepted | []',
		'display-changed': 'live/enter-armed [I] | accepted | [{"type":"notify-indicators","indicators":["I"]}]',
		destroyed: 'destroyed | accepted | []',
	},
	'live/bare': {
		pressed: 'live/bare [] | proposed | [{"type":"propose-change","checked":true,"cause":"click"}]',
		'pressed/checked': 'live/bare [] | proposed | [{"type":"propose-change","checked":false,"cause":"click"}]',
		'native-input-clicked': 'live/bare [] | proposed | [{"type":"propose-change","checked":true,"cause":"input"}]',
		'native-input-clicked/checked':
			'live/bare [] | proposed | [{"type":"propose-change","checked":false,"cause":"input"}]',
		'toggle-requested': 'live/bare [] | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'toggle-requested/checked': 'live/bare [] | proposed | [{"type":"propose-change","checked":false,"cause":null}]',
		'toggle-requested/seen-before-the-change':
			'live/bare [] | proposed | [{"type":"propose-change","checked":true,"cause":null}]',
		'enter-key-pressed': 'live/enter-armed [] | accepted | []',
		'enter-key-released': 'live/bare [] | ignored | []',
		'native-input-focused': 'live/bare [] | accepted | [{"type":"focus-button"}]',
		'button-blurred': 'live/bare [] | ignored | []',
		'indicator-added': 'live [I] | accepted | []',
		'indicator-added/other': 'live [J] | accepted | []',
		'indicator-removed': 'live/bare [] | ignored | []',
		'display-changed': 'live/bare [] | ignored | []',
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
		'enter-key-released': 'destroyed | ignored | []',
		'native-input-focused': 'destroyed | ignored | []',
		'button-blurred': 'destroyed | ignored | []',
		'indicator-added': 'destroyed | ignored | []',
		'indicator-added/other': 'destroyed | ignored | []',
		'indicator-removed': 'destroyed | ignored | []',
		'display-changed': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function rowOf(state: State): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			if (state.enterKey === 'armed') return 'live/enter-armed';
			return state.indicators.length === 0 ? 'live/bare' : 'live';
		}
	}
}

function labelOf(state: State): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			return `${rowOf(state)} [${state.indicators.join(',')}]`;
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const sent: Column = columns[column];
	const step = nextBrnCheckboxState(starts[row], sent.event, sent.context);
	return [labelOf(step.state), step.result.decision, JSON.stringify(step.commands)].join(' | ');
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
