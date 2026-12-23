import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { AWAITING_AUTOFILL_ROWS } from './brn-combobox-table-awaiting-autofill.test';
import { AWAITING_CLEAR_ROWS } from './brn-combobox-table-awaiting-clear.test';
import { AWAITING_ROWS } from './brn-combobox-table-awaiting.test';
import { CLOSED_AUTOFILL_UNLISTED_ROWS } from './brn-combobox-table-closed-autofill-unlisted.test';
import { CLOSED_MULTIPLE_ROWS } from './brn-combobox-table-closed-multiple.test';
import { CLOSED_OTHER_ROWS } from './brn-combobox-table-closed-other.test';
import { CLOSED_POPUP_ROWS } from './brn-combobox-table-closed-popup.test';
import { CLOSED_PROPOSING_ROWS } from './brn-combobox-table-closed-proposing.test';
import { CLOSED_TYPED_ROWS } from './brn-combobox-table-closed-typed.test';
import { CLOSED_ROWS } from './brn-combobox-table-closed.test';
import { CLOSING_ARROW_ROWS } from './brn-combobox-table-closing-arrow.test';
import { CLOSING_IN_POPUP_ARROW_ROWS } from './brn-combobox-table-closing-in-popup-arrow.test';
import { CLOSING_IN_POPUP_ASKING_ROWS } from './brn-combobox-table-closing-in-popup-asking.test';
import { CLOSING_IN_POPUP_TYPED_ROWS } from './brn-combobox-table-closing-in-popup-typed.test';
import { CLOSING_IN_POPUP_UNTOUCHED_ROWS } from './brn-combobox-table-closing-in-popup-untouched.test';
import { CLOSING_IN_POPUP_ROWS } from './brn-combobox-table-closing-in-popup.test';
import { CLOSING_ITEMS_RENDERING_ROWS } from './brn-combobox-table-closing-items-rendering.test';
import { CLOSING_PROPOSING_ROWS } from './brn-combobox-table-closing-proposing.test';
import { CLOSING_ROWS } from './brn-combobox-table-closing.test';
import { type ColumnName, columns, outcomeOf } from './brn-combobox-table-columns.test';
import { DESTROYED_ROWS } from './brn-combobox-table-destroyed.test';
import { stateKinds } from './brn-combobox-table-fixture.test';
import { ITEMS_RENDERING_ROWS } from './brn-combobox-table-items-rendering.test';
import { LISTED_CLOSING_ROWS } from './brn-combobox-table-listed-closing.test';
import { LISTED_ROWS } from './brn-combobox-table-listed.test';
import { OPEN_IN_POPUP_CHANGED_ROWS } from './brn-combobox-table-open-in-popup-changed.test';
import { OPEN_IN_POPUP_ROWS } from './brn-combobox-table-open-in-popup.test';
import { OPEN_ITEMS_RENDERING_ROWS } from './brn-combobox-table-open-items-rendering.test';
import { OPEN_LIST_RENDERED_ROWS } from './brn-combobox-table-open-list-rendered.test';
import { OPEN_MULTIPLE_PICKING_ROWS } from './brn-combobox-table-open-multiple-picking.test';
import { OPEN_MULTIPLE_ROWS } from './brn-combobox-table-open-multiple.test';
import { OPEN_TYPED_ROWS } from './brn-combobox-table-open-typed.test';
import { OPEN_ROWS } from './brn-combobox-table-open.test';
import { PICKING_ROWS } from './brn-combobox-table-picking.test';
import { type Row, rowOf, starts } from './brn-combobox-table-starts.test';

const table: Record<Row, Record<ColumnName, string>> = {
	...CLOSED_ROWS,
	...CLOSED_PROPOSING_ROWS,
	...CLOSED_OTHER_ROWS,
	...CLOSED_MULTIPLE_ROWS,
	...CLOSED_POPUP_ROWS,
	...CLOSED_TYPED_ROWS,
	...OPEN_ROWS,
	...OPEN_TYPED_ROWS,
	...OPEN_MULTIPLE_ROWS,
	...OPEN_MULTIPLE_PICKING_ROWS,
	...PICKING_ROWS,
	...AWAITING_ROWS,
	...CLOSING_ROWS,
	...CLOSING_PROPOSING_ROWS,
	...CLOSING_ARROW_ROWS,
	...LISTED_ROWS,
	...OPEN_LIST_RENDERED_ROWS,
	...LISTED_CLOSING_ROWS,
	...AWAITING_AUTOFILL_ROWS,
	...CLOSED_AUTOFILL_UNLISTED_ROWS,
	...ITEMS_RENDERING_ROWS,
	...OPEN_ITEMS_RENDERING_ROWS,
	...CLOSING_ITEMS_RENDERING_ROWS,
	...CLOSING_IN_POPUP_ROWS,
	...CLOSING_IN_POPUP_ASKING_ROWS,
	...CLOSING_IN_POPUP_TYPED_ROWS,
	...OPEN_IN_POPUP_ROWS,
	...OPEN_IN_POPUP_CHANGED_ROWS,
	...AWAITING_CLEAR_ROWS,
	...CLOSING_IN_POPUP_ARROW_ROWS,
	...CLOSING_IN_POPUP_UNTOUCHED_ROWS,
	...DESTROYED_ROWS,
};

const EXTRA_ROWS = [
	'open/typed',
	'open/picking',
	'open/awaiting-items',
	'closed/proposing',
	'closed/arrow-opening',
	'closed/in-popup',
	'closed/typed',
	'closed/multiple',
	'open/multiple',
	'open/multiple-picking',
	'closing/proposing',
	'closing/arrow-opening',
	'closed/list-rendered',
	'open/list-rendered',
	'closing/list-rendered',
	'closed/awaiting-autofill',
	'closed/autofill-unlisted',
	'closed/items-rendering',
	'open/items-rendering',
	'closing/items-rendering',
	'open/in-popup',
	'open/in-popup-changed',
	'open/awaiting-clear',
	'closing/in-popup-arrow',
	'closing/in-popup-untouched',
	'closing/in-popup',
	'closing/in-popup-typed',
	'closing/in-popup-asking',
];

function declared(modelSource: string, typeName: string, discriminant: 'kind' | 'type'): string[] {
	const start = modelSource.indexOf(`export type ${typeName}`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const unions = [...block.matchAll(new RegExp(`\\b${discriminant}: ((?:'[^']+'(?:\\s*\\|\\s*)?)+)`, 'g'))];
	const found = unions.flatMap((match) =>
		[...(match[1] ?? '').matchAll(/'([^']+)'/g)].map((literal) => literal[1] ?? ''),
	);
	return [...new Set(found)].sort();
}

function columnTypes(): Record<string, string[]> {
	const byType: Record<string, string[]> = {};
	for (const name of Object.keys(columns) as ColumnName[]) {
		const type = columns[name].event.type;
		byType[type] = [...(byType[type] ?? []), name];
	}
	return byType;
}

describe('combobox transition table', () => {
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
		let source = '';

		it('reads the model source', async () => {
			source = await commands.readFile('combobox-next/src/lib/model/brn-combobox-model.ts');
			expect(source).toContain('export type BrnComboboxEvent');
		});

		it('has a row for every state kind, for a typed query, for a pending value proposal and for multiple selection closed, open and with a pending pick, and for a close with a pending pick or an arrow reopen, and for a rendered list and a waiting autofill', () => {
			expect([...stateKinds].sort()).toEqual(declared(source, 'BrnComboboxState', 'kind'));
			expect(Object.keys(table).sort()).toEqual([...stateKinds, ...EXTRA_ROWS].sort());
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has at least one column for every declared event type', () => {
			expect(Object.keys(columnTypes()).sort()).toEqual(declared(source, 'BrnComboboxEvent', 'type'));
		});

		it('gives every row every column', () => {
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
