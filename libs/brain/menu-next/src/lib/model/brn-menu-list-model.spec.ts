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
	contested: { kind: 'contested', lists: ['a', 'b'] },
} as const satisfies Record<BrnMenuListState<string>['kind'], BrnMenuListState<string>>;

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
		'list-rendered/other': 'contested(ab) | await-render',
		'list-rendered/third': 'contested(ac) | await-render',
		'list-removed': 'none | ',
		'list-removed/other': 'rendered(a) | ',
		'render-settled': 'rendered(a) | ',
	},
	contested: {
		'list-rendered': 'contested(ab) | ',
		'list-rendered/other': 'contested(ab) | ',
		'list-rendered/third': 'contested(abc) | await-render',
		'list-removed': 'rendered(b) | ',
		'list-removed/other': 'rendered(a) | ',
		'render-settled': 'contested(ab) | report-second-list',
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
			return `contested(${state.lists.join('')})`;
		}
	}
}

describe('menu list transition table', () => {
	for (const row of Object.keys(table) as (keyof typeof starts)[]) {
		for (const column of Object.keys(columns) as (keyof typeof columns)[]) {
			it(`${row} x ${column} gives ${table[row][column]}`, () => {
				const step = nextBrnMenuListState<string>(starts[row], columns[column]);
				const commands = step.commands.map((command) => command.type).join(', ');
				expect(`${described(step.state)} | ${commands}`).toBe(table[row][column]);
			});
		}
	}

	it('gives the menu role to the newest list', () => {
		expect(brnMenuListOf<string>(starts.none)).toBeNull();
		expect(brnMenuListOf<string>(starts.rendered)).toBe('a');
		expect(brnMenuListOf<string>(starts.contested)).toBe('b');
	});
});
