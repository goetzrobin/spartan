import { describe, expect, it } from 'vitest';
import {
	BRN_NO_MENU_LIST,
	type BrnMenuListEvent,
	type BrnMenuListState,
	brnMenuListOf,
	nextBrnMenuListState,
} from './brn-menu-list-model';

const byKind = {
	none: { none: { kind: 'none' } },
	rendered: { rendered: { kind: 'rendered', list: 'a' } },
	contested: {
		'contested/awaiting': { kind: 'contested', lists: ['a', 'b'], report: 'awaiting' },
		'contested/awaiting-three': { kind: 'contested', lists: ['a', 'b', 'c'], report: 'awaiting' },
		'contested/reported': { kind: 'contested', lists: ['a', 'b'], report: 'reported' },
		'contested/reported-three': { kind: 'contested', lists: ['a', 'b', 'c'], report: 'reported' },
	},
} as const satisfies {
	readonly [Kind in BrnMenuListState<string>['kind']]: Record<
		string,
		Extract<BrnMenuListState<string>, { readonly kind: Kind }>
	>;
};

const starts = { ...byKind.none, ...byKind.rendered, ...byKind.contested };

const columns = {
	'list-rendered': { type: 'list-rendered', list: 'a' },
	'list-rendered/other': { type: 'list-rendered', list: 'b' },
	'list-rendered/third': { type: 'list-rendered', list: 'c' },
	'list-removed': { type: 'list-removed', list: 'a' },
	'list-removed/other': { type: 'list-removed', list: 'b' },
	'render-settled': { type: 'render-settled' },
} as const satisfies Record<string, BrnMenuListEvent<string>>;

const table: { readonly [Row in keyof typeof starts]: { readonly [Column in keyof typeof columns]: string } } = {
	none: {
		'list-rendered': 'rendered(a) | ',
		'list-rendered/other': 'rendered(b) | ',
		'list-rendered/third': 'rendered(c) | ',
		'list-removed': 'none | ',
		'list-removed/other': 'none | ',
		'render-settled': 'none | ',
	},
	rendered: {
		'list-rendered': 'rendered(a) | ',
		'list-rendered/other': 'contested(ab,awaiting) | await-render',
		'list-rendered/third': 'contested(ac,awaiting) | await-render',
		'list-removed': 'none | ',
		'list-removed/other': 'rendered(a) | ',
		'render-settled': 'rendered(a) | ',
	},
	'contested/awaiting': {
		'list-rendered': 'contested(ab,awaiting) | ',
		'list-rendered/other': 'contested(ab,awaiting) | ',
		'list-rendered/third': 'contested(abc,awaiting) | ',
		'list-removed': 'rendered(b) | ',
		'list-removed/other': 'rendered(a) | ',
		'render-settled': 'contested(ab,reported) | report-second-list',
	},
	'contested/awaiting-three': {
		'list-rendered': 'contested(abc,awaiting) | ',
		'list-rendered/other': 'contested(abc,awaiting) | ',
		'list-rendered/third': 'contested(abc,awaiting) | ',
		'list-removed': 'contested(bc,awaiting) | ',
		'list-removed/other': 'contested(ac,awaiting) | ',
		'render-settled': 'contested(abc,reported) | report-second-list',
	},
	'contested/reported': {
		'list-rendered': 'contested(ab,reported) | ',
		'list-rendered/other': 'contested(ab,reported) | ',
		'list-rendered/third': 'contested(abc,reported) | ',
		'list-removed': 'rendered(b) | ',
		'list-removed/other': 'rendered(a) | ',
		'render-settled': 'contested(ab,reported) | ',
	},
	'contested/reported-three': {
		'list-rendered': 'contested(abc,reported) | ',
		'list-rendered/other': 'contested(abc,reported) | ',
		'list-rendered/third': 'contested(abc,reported) | ',
		'list-removed': 'contested(bc,reported) | ',
		'list-removed/other': 'contested(ac,reported) | ',
		'render-settled': 'contested(abc,reported) | ',
	},
};

function described(state: BrnMenuListState<string>): string {
	switch (state.kind) {
		case 'none': {
			return 'none';
		}
		case 'rendered': {
			return `rendered(${state.list})`;
		}
		case 'contested': {
			return `contested(${state.lists.join('')},${state.report})`;
		}
	}
}

describe('menu list transition table', () => {
	it('has the rows of every state kind', () => {
		expect(Object.keys(table)).toEqual(Object.values(byKind).flatMap((rows) => Object.keys(rows)));
	});

	for (const row of Object.keys(table) as (keyof typeof starts)[]) {
		for (const column of Object.keys(columns) as (keyof typeof columns)[]) {
			it(`${row} x ${column} gives ${table[row][column]}`, () => {
				const step = nextBrnMenuListState<string>(starts[row], columns[column]);
				const commands = step.commands.map((command) => command.type).join(', ');
				expect(`${described(step.state)} | ${commands}`).toBe(table[row][column]);
			});
		}
	}

	it('starts without a list', () => {
		expect(BRN_NO_MENU_LIST).toEqual(starts.none);
	});

	it('gives the menu role to the newest list', () => {
		expect(brnMenuListOf<string>(starts.none)).toBeNull();
		expect(brnMenuListOf<string>(starts.rendered)).toBe('a');
		expect(brnMenuListOf<string>(starts['contested/awaiting'])).toBe('b');
	});
});
