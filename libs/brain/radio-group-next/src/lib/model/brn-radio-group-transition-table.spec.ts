import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	groupColumns,
	groupOutcomeOf,
	groupStarts,
	type GroupColumn,
	type GroupRow,
} from './brn-radio-table-fixture.test';

const table: Record<GroupRow, Record<GroupColumn, string>> = {
	resting: {
		'arrow-key-pressed': 'navigating | focused none | accepted | []',
		'arrow-key-released': 'resting | focused none | ignored | []',
		'radio-focused': 'resting | focused radio-b | accepted | []',
		'radio-focused/blocked': 'resting | focused radio-b | accepted | []',
		'radio-focused/same': 'resting | focused radio-a | accepted | []',
		'radio-pressed': 'resting | focused none | proposed | [{"type":"propose-change","value":"b","cause":"click"}]',
		'radio-pressed/blocked': 'resting | focused none | ignored | []',
		'native-input-clicked':
			'resting | focused none | proposed | [{"type":"propose-change","value":"b","cause":"input"}]',
		'native-input-clicked/blocked': 'resting | focused none | ignored | []',
		'native-input-focused': 'resting | focused none | accepted | [{"type":"focus-radio","radio":"radio-b"}]',
		'radio-disabled': 'resting | focused none | ignored | []',
		'radio-disabled/other': 'resting | focused none | ignored | []',
		'focus-left': 'resting | focused none | ignored | []',
		'select-requested': 'resting | focused none | proposed | [{"type":"propose-change","value":"c","cause":null}]',
		destroyed: 'destroyed | accepted | []',
	},
	'resting/focused': {
		'arrow-key-pressed': 'navigating | focused radio-a | accepted | []',
		'arrow-key-released': 'resting | focused radio-a | ignored | []',
		'radio-focused': 'resting | focused radio-b | accepted | []',
		'radio-focused/blocked': 'resting | focused radio-b | accepted | []',
		'radio-focused/same': 'resting | focused radio-a | ignored | []',
		'radio-pressed': 'resting | focused radio-a | proposed | [{"type":"propose-change","value":"b","cause":"click"}]',
		'radio-pressed/blocked': 'resting | focused radio-a | ignored | []',
		'native-input-clicked':
			'resting | focused radio-a | proposed | [{"type":"propose-change","value":"b","cause":"input"}]',
		'native-input-clicked/blocked': 'resting | focused radio-a | ignored | []',
		'native-input-focused': 'resting | focused radio-a | accepted | [{"type":"focus-radio","radio":"radio-b"}]',
		'radio-disabled': 'resting | focused none | accepted | [{"type":"report-focus-lost"}]',
		'radio-disabled/other': 'resting | focused radio-a | ignored | []',
		'focus-left': 'resting | focused none | accepted | []',
		'select-requested': 'resting | focused radio-a | proposed | [{"type":"propose-change","value":"c","cause":null}]',
		destroyed: 'destroyed | accepted | []',
	},
	navigating: {
		'arrow-key-pressed': 'navigating | focused none | ignored | []',
		'arrow-key-released': 'resting | focused none | accepted | []',
		'radio-focused': 'resting | focused radio-b | proposed | [{"type":"propose-change","value":"b","cause":"focus"}]',
		'radio-focused/blocked': 'resting | focused radio-b | accepted | []',
		'radio-focused/same':
			'resting | focused radio-a | proposed | [{"type":"propose-change","value":"a","cause":"focus"}]',
		'radio-pressed': 'navigating | focused none | proposed | [{"type":"propose-change","value":"b","cause":"click"}]',
		'radio-pressed/blocked': 'navigating | focused none | ignored | []',
		'native-input-clicked':
			'navigating | focused none | proposed | [{"type":"propose-change","value":"b","cause":"input"}]',
		'native-input-clicked/blocked': 'navigating | focused none | ignored | []',
		'native-input-focused': 'navigating | focused none | accepted | [{"type":"focus-radio","radio":"radio-b"}]',
		'radio-disabled': 'navigating | focused none | ignored | []',
		'radio-disabled/other': 'navigating | focused none | ignored | []',
		'focus-left': 'resting | focused none | accepted | []',
		'select-requested': 'navigating | focused none | proposed | [{"type":"propose-change","value":"c","cause":null}]',
		destroyed: 'destroyed | accepted | []',
	},
	'navigating/focused': {
		'arrow-key-pressed': 'navigating | focused radio-a | ignored | []',
		'arrow-key-released': 'resting | focused radio-a | accepted | []',
		'radio-focused': 'resting | focused radio-b | proposed | [{"type":"propose-change","value":"b","cause":"focus"}]',
		'radio-focused/blocked': 'resting | focused radio-b | accepted | []',
		'radio-focused/same':
			'resting | focused radio-a | proposed | [{"type":"propose-change","value":"a","cause":"focus"}]',
		'radio-pressed':
			'navigating | focused radio-a | proposed | [{"type":"propose-change","value":"b","cause":"click"}]',
		'radio-pressed/blocked': 'navigating | focused radio-a | ignored | []',
		'native-input-clicked':
			'navigating | focused radio-a | proposed | [{"type":"propose-change","value":"b","cause":"input"}]',
		'native-input-clicked/blocked': 'navigating | focused radio-a | ignored | []',
		'native-input-focused': 'navigating | focused radio-a | accepted | [{"type":"focus-radio","radio":"radio-b"}]',
		'radio-disabled': 'resting | focused none | accepted | [{"type":"report-focus-lost"}]',
		'radio-disabled/other': 'navigating | focused radio-a | ignored | []',
		'focus-left': 'resting | focused none | accepted | []',
		'select-requested':
			'navigating | focused radio-a | proposed | [{"type":"propose-change","value":"c","cause":null}]',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		'arrow-key-pressed': 'destroyed | ignored | []',
		'arrow-key-released': 'destroyed | ignored | []',
		'radio-focused': 'destroyed | ignored | []',
		'radio-focused/blocked': 'destroyed | ignored | []',
		'radio-focused/same': 'destroyed | ignored | []',
		'radio-pressed': 'destroyed | ignored | []',
		'radio-pressed/blocked': 'destroyed | ignored | []',
		'native-input-clicked': 'destroyed | ignored | []',
		'native-input-clicked/blocked': 'destroyed | ignored | []',
		'native-input-focused': 'destroyed | ignored | []',
		'radio-disabled': 'destroyed | ignored | []',
		'radio-disabled/other': 'destroyed | ignored | []',
		'focus-left': 'destroyed | ignored | []',
		'select-requested': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-radio-group-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('radio group transition table', () => {
	for (const row of Object.keys(table) as GroupRow[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as GroupColumn[]) {
				test(column, () => {
					expect(groupOutcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('radio-group-next/src/lib/model/brn-radio-group-model.ts');
			stateKinds = declared(source, 'BrnRadioGroupState', 'kind');
			eventTypes = declared(source, 'BrnRadioGroupEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			expect(Object.entries(groupStarts).map(([row, state]) => [row, state.kind as string])).toEqual(
				Object.keys(groupStarts).map((row) => [row, typeOf(row)]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(groupColumns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(groupColumns).map(([column, event]) => [column, event.type])).toEqual(
				Object.keys(groupColumns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as GroupRow[]) {
				expect(Object.keys(table[row])).toEqual(Object.keys(groupColumns));
			}
		});
	});
});
