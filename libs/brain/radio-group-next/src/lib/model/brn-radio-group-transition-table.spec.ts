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
		'arrow-key-pressed': 'navigating | accepted | []',
		'radio-focused': 'resting | ignored | []',
		'radio-focused/blocked': 'resting | ignored | []',
		'radio-pressed': 'resting | proposed | [{"type":"propose-change","value":"b","cause":"click"}]',
		'radio-pressed/blocked': 'resting | ignored | []',
		'native-input-clicked': 'resting | proposed | [{"type":"propose-change","value":"b","cause":"input"}]',
		'native-input-clicked/blocked': 'resting | ignored | []',
		'native-input-focused': 'resting | accepted | [{"type":"focus-radio","radio":"radio-b"}]',
		'focused-radio-disabled': 'resting | accepted | [{"type":"release-focus"}]',
		'focus-left': 'resting | ignored | []',
		'select-requested': 'resting | proposed | [{"type":"propose-change","value":"c","cause":null}]',
		destroyed: 'destroyed | accepted | []',
	},
	navigating: {
		'arrow-key-pressed': 'navigating | ignored | []',
		'radio-focused': 'resting | proposed | [{"type":"propose-change","value":"b","cause":"focus"}]',
		'radio-focused/blocked': 'navigating | ignored | []',
		'radio-pressed': 'navigating | proposed | [{"type":"propose-change","value":"b","cause":"click"}]',
		'radio-pressed/blocked': 'navigating | ignored | []',
		'native-input-clicked': 'navigating | proposed | [{"type":"propose-change","value":"b","cause":"input"}]',
		'native-input-clicked/blocked': 'navigating | ignored | []',
		'native-input-focused': 'navigating | accepted | [{"type":"focus-radio","radio":"radio-b"}]',
		'focused-radio-disabled': 'navigating | accepted | [{"type":"release-focus"}]',
		'focus-left': 'resting | accepted | []',
		'select-requested': 'navigating | proposed | [{"type":"propose-change","value":"c","cause":null}]',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		'arrow-key-pressed': 'destroyed | ignored | []',
		'radio-focused': 'destroyed | ignored | []',
		'radio-focused/blocked': 'destroyed | ignored | []',
		'radio-pressed': 'destroyed | ignored | []',
		'radio-pressed/blocked': 'destroyed | ignored | []',
		'native-input-clicked': 'destroyed | ignored | []',
		'native-input-clicked/blocked': 'destroyed | ignored | []',
		'native-input-focused': 'destroyed | ignored | []',
		'focused-radio-disabled': 'destroyed | ignored | []',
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
			expect(Object.entries(groupStarts).map(([row, state]) => [row, state.kind])).toEqual(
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
