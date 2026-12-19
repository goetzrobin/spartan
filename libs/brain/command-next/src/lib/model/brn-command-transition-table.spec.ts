import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { columns, outcomeOf, starts, type Column, type Row } from './brn-command-table-fixture.test';

const table: Record<Row, Record<Column, string>> = {
	live: {
		'key-pressed/enter':
			'live | disabled -,- | forms -,- | prevent | [{"type":"select-item","key":"a","reason":"enter-key"}]',
		'key-pressed/arrow-down': 'live | disabled -,- | forms -,- | prevent | [{"type":"move-highlight","move":"next"}]',
		'key-pressed/meta-up': 'live | disabled -,- | forms -,- | prevent | [{"type":"move-highlight","move":"first"}]',
		'key-pressed/alt-down':
			'live | disabled -,- | forms -,- | prevent | [{"type":"highlight-item","key":"apple","reason":"keyboard"}]',
		'key-pressed/vim-k': 'live | disabled -,- | forms -,- | prevent | [{"type":"move-highlight","move":"previous"}]',
		'key-pressed/home': 'live | disabled -,- | forms -,- | default | []',
		'key-pressed/composing': 'live | disabled -,- | forms -,- | default | []',
		'item-pressed':
			'live | disabled -,- | forms -,- | default | [{"type":"highlight-item","key":"b","reason":"pointer"},{"type":"select-item","key":"b","reason":"item-press"}]',
		'item-pressed/disabled': 'live | disabled -,- | forms -,- | default | []',
		'search-proposed':
			'live | disabled -,- | forms -,- | default | [{"type":"accept-search","value":"ap","reason":"input-change"}]',
		'search-input-changed': 'live | disabled -,- | forms -,- | default | [{"type":"apply-search","value":"ap"}]',
		'form-value-written': 'live | disabled -,- | forms -,- | default | [{"type":"apply-search","value":"ap"}]',
		'disabled-input-changed': 'live | disabled -,- | forms -,- | default | []',
		'form-disabled-changed': 'live | disabled -,form | forms -,- | default | []',
		'form-change-registered': 'live | disabled -,- | forms change,- | default | []',
		'form-touch-registered': 'live | disabled -,- | forms -,touch | default | []',
		'input-blurred': 'live | disabled -,- | forms -,- | default | []',
		destroyed: 'destroyed | default | []',
	},
	'live/disabled': {
		'key-pressed/enter': 'live | disabled input,- | forms -,- | default | []',
		'key-pressed/arrow-down': 'live | disabled input,- | forms -,- | default | []',
		'key-pressed/meta-up': 'live | disabled input,- | forms -,- | default | []',
		'key-pressed/alt-down': 'live | disabled input,- | forms -,- | default | []',
		'key-pressed/vim-k': 'live | disabled input,- | forms -,- | default | []',
		'key-pressed/home': 'live | disabled input,- | forms -,- | default | []',
		'key-pressed/composing': 'live | disabled input,- | forms -,- | default | []',
		'item-pressed': 'live | disabled input,- | forms -,- | default | []',
		'item-pressed/disabled': 'live | disabled input,- | forms -,- | default | []',
		'search-proposed':
			'live | disabled input,- | forms -,- | default | [{"type":"accept-search","value":"ap","reason":"input-change"}]',
		'search-input-changed': 'live | disabled input,- | forms -,- | default | [{"type":"apply-search","value":"ap"}]',
		'form-value-written': 'live | disabled input,- | forms -,- | default | [{"type":"apply-search","value":"ap"}]',
		'disabled-input-changed': 'live | disabled -,- | forms -,- | default | []',
		'form-disabled-changed': 'live | disabled input,form | forms -,- | default | []',
		'form-change-registered': 'live | disabled input,- | forms change,- | default | []',
		'form-touch-registered': 'live | disabled input,- | forms -,touch | default | []',
		'input-blurred': 'live | disabled input,- | forms -,- | default | []',
		destroyed: 'destroyed | default | []',
	},
	'live/forms': {
		'key-pressed/enter':
			'live | disabled -,- | forms change,touch | prevent | [{"type":"select-item","key":"a","reason":"enter-key"}]',
		'key-pressed/arrow-down':
			'live | disabled -,- | forms change,touch | prevent | [{"type":"move-highlight","move":"next"}]',
		'key-pressed/meta-up':
			'live | disabled -,- | forms change,touch | prevent | [{"type":"move-highlight","move":"first"}]',
		'key-pressed/alt-down':
			'live | disabled -,- | forms change,touch | prevent | [{"type":"highlight-item","key":"apple","reason":"keyboard"}]',
		'key-pressed/vim-k':
			'live | disabled -,- | forms change,touch | prevent | [{"type":"move-highlight","move":"previous"}]',
		'key-pressed/home': 'live | disabled -,- | forms change,touch | default | []',
		'key-pressed/composing': 'live | disabled -,- | forms change,touch | default | []',
		'item-pressed':
			'live | disabled -,- | forms change,touch | default | [{"type":"highlight-item","key":"b","reason":"pointer"},{"type":"select-item","key":"b","reason":"item-press"}]',
		'item-pressed/disabled': 'live | disabled -,- | forms change,touch | default | []',
		'search-proposed':
			'live | disabled -,- | forms change,touch | default | [{"type":"accept-search","value":"ap","reason":"input-change"},{"type":"notify-form-change","value":"ap"}]',
		'search-input-changed':
			'live | disabled -,- | forms change,touch | default | [{"type":"apply-search","value":"ap"}]',
		'form-value-written': 'live | disabled -,- | forms change,touch | default | [{"type":"apply-search","value":"ap"}]',
		'disabled-input-changed': 'live | disabled -,- | forms change,touch | default | []',
		'form-disabled-changed': 'live | disabled -,form | forms change,touch | default | []',
		'form-change-registered': 'live | disabled -,- | forms change,touch | default | []',
		'form-touch-registered': 'live | disabled -,- | forms change,touch | default | []',
		'input-blurred': 'live | disabled -,- | forms change,touch | default | [{"type":"notify-form-touch"}]',
		destroyed: 'destroyed | default | []',
	},
	destroyed: {
		'key-pressed/enter': 'destroyed | default | []',
		'key-pressed/arrow-down': 'destroyed | default | []',
		'key-pressed/meta-up': 'destroyed | default | []',
		'key-pressed/alt-down': 'destroyed | default | []',
		'key-pressed/vim-k': 'destroyed | default | []',
		'key-pressed/home': 'destroyed | default | []',
		'key-pressed/composing': 'destroyed | default | []',
		'item-pressed': 'destroyed | default | []',
		'item-pressed/disabled': 'destroyed | default | []',
		'search-proposed': 'destroyed | default | []',
		'search-input-changed': 'destroyed | default | []',
		'form-value-written': 'destroyed | default | []',
		'disabled-input-changed': 'destroyed | default | []',
		'form-disabled-changed': 'destroyed | default | []',
		'form-change-registered': 'destroyed | default | []',
		'form-touch-registered': 'destroyed | default | []',
		'input-blurred': 'destroyed | default | []',
		destroyed: 'destroyed | default | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union} =`);
	if (start === -1) throw new Error(`${union} is not declared in brn-command-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('command transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as Column[]) {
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
			const source = await commands.readFile('command-next/src/lib/model/brn-command-model.ts');
			stateKinds = declared(source, 'BrnCommandState', 'kind');
			eventTypes = declared(source, 'BrnCommandEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			expect(Object.entries(starts).map(([row, state]) => [row, state.kind as string])).toEqual(
				Object.keys(starts).map((row) => [row, typeOf(row)]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, event]) => [column, event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) {
				expect(Object.keys(table[row])).toEqual(Object.keys(columns));
			}
		});
	});
});
