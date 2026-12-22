import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { CLOSED_ROWS } from './brn-autocomplete-table-closed.test';
import { CLOSING_ROWS } from './brn-autocomplete-table-closing.test';
import { type ColumnName, columns, outcomeOf } from './brn-autocomplete-table-columns.test';
import { type Row, rowOf, starts, stateKinds } from './brn-autocomplete-table-fixture.test';
import { IN_POPUP_ROWS } from './brn-autocomplete-table-in-popup.test';
import { INLINE_COMPLETING_ROWS } from './brn-autocomplete-table-inline-completing.test';
import { INLINE_FOCUS_ROWS } from './brn-autocomplete-table-inline-focus.test';
import { INLINE_MORE_ROWS } from './brn-autocomplete-table-inline-more.test';
import { INLINE_PICK_ROWS } from './brn-autocomplete-table-inline-pick.test';
import { INLINE_REINDEX_ROWS } from './brn-autocomplete-table-inline-reindex.test';
import { INLINE_TYPING_ROWS } from './brn-autocomplete-table-inline-typing.test';
import { INLINE_ROWS } from './brn-autocomplete-table-inline.test';
import { OPEN_OTHER_ROWS } from './brn-autocomplete-table-open-other.test';
import { OPEN_PICK_ROWS } from './brn-autocomplete-table-open-pick.test';
import { OPEN_ROWS } from './brn-autocomplete-table-open.test';
import { REINDEX_ROWS } from './brn-autocomplete-table-reindex.test';
import { RENDER_ROWS } from './brn-autocomplete-table-render.test';
import { SUBMIT_ROWS } from './brn-autocomplete-table-submit.test';

const table: Record<Row, Record<ColumnName, string>> = {
	...CLOSED_ROWS,
	...CLOSING_ROWS,
	...OPEN_ROWS,
	...OPEN_OTHER_ROWS,
	...OPEN_PICK_ROWS,
	...SUBMIT_ROWS,
	...RENDER_ROWS,
	...REINDEX_ROWS,
	...INLINE_ROWS,
	...INLINE_FOCUS_ROWS,
	...INLINE_PICK_ROWS,
	...INLINE_TYPING_ROWS,
	...INLINE_REINDEX_ROWS,
	...INLINE_MORE_ROWS,
	...INLINE_COMPLETING_ROWS,
	...IN_POPUP_ROWS,
};

const EXTRA_ROWS = [
	'closed/arrow-opening',
	'open/highlighted',
	'open/hovered',
	'open/typing',
	'open/picking',
	'open/awaiting-submit',
	'open/picking-awaiting-submit',
	'closing/awaiting-submit',
	'closed/awaiting-submit',
	'open/queried',
	'open/awaiting-items',
	'open/completing',
	'open/reordering',
	'open/requeried',
	'open/awaiting-render',
	'closing/awaiting-render',
	'closed/awaiting-render',
	'inline/highlighted',
	'inline/focused',
	'inline/left',
	'inline/window-away',
	'inline/queried-unfocused',
	'inline/awaiting-render',
	'inline/hovered',
	'inline/typing',
	'inline/popup-open',
	'inline/queried',
	'inline/picking',
	'inline/requeried',
	'inline/reordering',
	'inline/awaiting-submit',
	'inline/completing',
	'closed/in-popup',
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

describe('autocomplete transition table', () => {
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
			source = await commands.readFile('autocomplete-next/src/lib/model/brn-autocomplete-model.ts');
			expect(source).toContain('export type BrnAutocompleteEvent');
		});

		it('has a row for every state kind, for an arrow key waiting to open, for a keyboard and a pointer highlight, for a typed edit waiting for its value, for a keyboard pick waiting for its own click, for a submit waiting for the picked value while open, with its click pending, while closing and once closed, for a typed query that keeps auto highlight armed, for items still to arrive and for an inline completion', () => {
			expect([...stateKinds].sort()).toEqual(declared(source, 'BrnAutocompleteState', 'kind'));
			expect(Object.keys(table).sort()).toEqual([...stateKinds, ...EXTRA_ROWS].sort());
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has at least one column for every declared event type', () => {
			expect(Object.keys(columnTypes()).sort()).toEqual(declared(source, 'BrnAutocompleteEvent', 'type'));
		});

		it('gives every row every column', () => {
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
