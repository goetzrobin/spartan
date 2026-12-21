import { describe, expect, it } from 'vitest';
import {
	BRN_NO_MENU_LIST,
	type BrnMenuListEvent,
	type BrnMenuListState,
	brnMenuListOf,
	nextBrnMenuListState,
} from './brn-menu-list-model';

const starts = {
	none: BRN_NO_MENU_LIST,
	rendered: { kind: 'rendered', list: 'a' },
} as const satisfies Record<string, BrnMenuListState<string>>;

const columns = {
	'list-rendered': { type: 'list-rendered', list: 'a' },
	'list-rendered/other': { type: 'list-rendered', list: 'b' },
	'list-removed': { type: 'list-removed', list: 'a' },
	'list-removed/other': { type: 'list-removed', list: 'b' },
} as const satisfies Record<string, BrnMenuListEvent<string>>;

const table: Record<keyof typeof starts, Record<keyof typeof columns, string | null>> = {
	none: { 'list-rendered': 'a', 'list-rendered/other': 'b', 'list-removed': null, 'list-removed/other': null },
	rendered: { 'list-rendered': 'a', 'list-rendered/other': 'a', 'list-removed': null, 'list-removed/other': 'a' },
};

describe('menu list transition table', () => {
	for (const row of Object.keys(table) as (keyof typeof starts)[]) {
		for (const column of Object.keys(columns) as (keyof typeof columns)[]) {
			it(`${row} x ${column} leaves ${table[row][column] ?? 'no list'}`, () => {
				const step = nextBrnMenuListState<string>(starts[row], columns[column]);
				expect(brnMenuListOf(step.state)).toBe(table[row][column]);
				expect(step.commands).toEqual([]);
				expect(step.result).toBe(row === 'rendered' && column === 'list-rendered/other' ? 'refused' : 'accepted');
			});
		}
	}
});
