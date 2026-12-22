import { describe, expect, it } from 'vitest';
import {
	BRN_MENU_FILTER_WITHOUT_INPUT,
	type BrnMenuFilterEvent,
	type BrnMenuFilterState,
	brnMenuFilterInputOf,
	brnMenuFilterReturnsFocus,
	nextBrnMenuFilterState,
} from './brn-menu-filter-model';

type State = BrnMenuFilterState<string>;

const starts = {
	'live/no-input': { kind: 'live', input: null, rendering: 'settled', focus: 'settled' },
	'live/settled': { kind: 'live', input: 'a', rendering: 'settled', focus: 'settled' },
	'live/pending': { kind: 'live', input: 'a', rendering: 'pending', focus: 'settled' },
	'live/returning': { kind: 'live', input: 'a', rendering: 'settled', focus: 'returning' },
	destroyed: { kind: 'destroyed' },
} as const satisfies Record<string, State>;

const columns = {
	'input-rendered': [{ type: 'input-rendered', input: 'b' }],
	'input-removed': [
		{ type: 'input-removed', input: 'a' },
		{ type: 'input-removed', input: 'b' },
	],
	'input-edited': [{ type: 'input-edited' }],
	'items-changed': [{ type: 'items-changed' }],
	'content-mutated': [{ type: 'content-mutated' }],
	'render-passed': [{ type: 'render-passed' }],
	'focus-return-asked': [{ type: 'focus-return-asked' }],
	'focus-returned': [{ type: 'focus-returned' }],
	destroyed: [{ type: 'destroyed' }],
} as const satisfies {
	readonly [Type in BrnMenuFilterEvent<string>['type']]: readonly Extract<
		BrnMenuFilterEvent<string>,
		{ readonly type: Type }
	>[];
};

const NONE = ['destroyed | '];

const table: {
	readonly [Row in keyof typeof starts]: { readonly [Column in keyof typeof columns]: readonly string[] };
} = {
	'live/no-input': {
		'input-rendered': ['b settled settled | '],
		'input-removed': ['- settled settled | ', '- settled settled | '],
		'input-edited': ['- pending settled | await-render'],
		'items-changed': ['- pending settled | await-render'],
		'content-mutated': ['- settled settled | read-items'],
		'render-passed': ['- settled settled | '],
		'focus-return-asked': ['- settled returning | return-focus'],
		'focus-returned': ['- settled settled | '],
		destroyed: NONE,
	},
	'live/settled': {
		'input-rendered': ['b settled settled | '],
		'input-removed': ['- settled settled | ', 'a settled settled | '],
		'input-edited': ['a pending settled | await-render'],
		'items-changed': ['a pending settled | await-render'],
		'content-mutated': ['a settled settled | read-items'],
		'render-passed': ['a settled settled | '],
		'focus-return-asked': ['a settled returning | return-focus'],
		'focus-returned': ['a settled settled | '],
		destroyed: NONE,
	},
	'live/pending': {
		'input-rendered': ['b pending settled | '],
		'input-removed': ['- pending settled | ', 'a pending settled | '],
		'input-edited': ['a pending settled | '],
		'items-changed': ['a pending settled | '],
		'content-mutated': ['a pending settled | read-items'],
		'render-passed': ['a settled settled | read-items, write-input'],
		'focus-return-asked': ['a pending returning | return-focus'],
		'focus-returned': ['a pending settled | '],
		destroyed: NONE,
	},
	'live/returning': {
		'input-rendered': ['b settled returning | '],
		'input-removed': ['- settled returning | ', 'a settled returning | '],
		'input-edited': ['a pending returning | await-render'],
		'items-changed': ['a pending returning | await-render'],
		'content-mutated': ['a settled returning | read-items'],
		'render-passed': ['a settled returning | '],
		'focus-return-asked': ['a settled returning | return-focus'],
		'focus-returned': ['a settled settled | '],
		destroyed: NONE,
	},
	destroyed: {
		'input-rendered': NONE,
		'input-removed': [...NONE, ...NONE],
		'input-edited': NONE,
		'items-changed': NONE,
		'content-mutated': NONE,
		'render-passed': NONE,
		'focus-return-asked': NONE,
		'focus-returned': NONE,
		destroyed: NONE,
	},
};

function described(state: State): string {
	switch (state.kind) {
		case 'live': {
			return `${state.input ?? '-'} ${state.rendering} ${state.focus}`;
		}
		case 'destroyed': {
			return 'destroyed';
		}
	}
}

describe('menu filter transition table', () => {
	for (const row of Object.keys(table) as (keyof typeof starts)[]) {
		for (const column of Object.keys(columns) as (keyof typeof columns)[]) {
			it(`${row} x ${column}`, () => {
				const outcomes = columns[column].map((event) => {
					const step = nextBrnMenuFilterState<string>(starts[row], event);
					return `${described(step.state)} | ${step.commands.map((command) => command.type).join(', ')}`;
				});
				expect(outcomes).toEqual(table[row][column]);
			});
		}
	}

	it('starts live, without an input', () => {
		expect(BRN_MENU_FILTER_WITHOUT_INPUT).toEqual(starts['live/no-input']);
	});

	it('derives the input and whether its focus is on the way back', () => {
		expect(Object.values(starts).map((state) => brnMenuFilterInputOf<string>(state))).toEqual([
			null,
			'a',
			'a',
			'a',
			null,
		]);
		expect(Object.values(starts).map((state) => brnMenuFilterReturnsFocus<string>(state))).toEqual([
			false,
			false,
			false,
			true,
			false,
		]);
	});
});
