import { describe, expect, it } from 'vitest';
import {
	type BrnMenuHandleEvent,
	type BrnMenuHandleOpening,
	type BrnMenuHandleState,
	type BrnMenuHandleVerdict,
	brnInitialMenuHandle,
	brnMenuHandleRoot,
	brnMenuHandleVerdict,
	nextBrnMenuHandle,
} from './brn-menu-handle';

type Root = 'a' | 'b' | 'c';
type Row = 'detached' | 'attached/a' | 'attached/a,b';
type Column = 'root-attached/a' | 'root-attached/c' | 'root-detached/a' | 'root-detached/b' | 'root-detached/c';

const starts: { readonly [Key in Row]: BrnMenuHandleState<Root> } = {
	detached: brnInitialMenuHandle(),
	'attached/a': { kind: 'attached', roots: ['a'] },
	'attached/a,b': { kind: 'attached', roots: ['a', 'b'] },
};

const columns: { readonly [Key in Column]: BrnMenuHandleEvent<Root> } = {
	'root-attached/a': { type: 'root-attached', root: 'a' },
	'root-attached/c': { type: 'root-attached', root: 'c' },
	'root-detached/a': { type: 'root-detached', root: 'a' },
	'root-detached/b': { type: 'root-detached', root: 'b' },
	'root-detached/c': { type: 'root-detached', root: 'c' },
};

function label(state: BrnMenuHandleState<Root>): string {
	switch (state.kind) {
		case 'detached': {
			return 'detached';
		}
		case 'attached': {
			return `attached/${state.roots.join(',')}`;
		}
	}
}

const table: { readonly [R in Row]: { readonly [C in Column]: string } } = {
	detached: {
		'root-attached/a': 'attached/a',
		'root-attached/c': 'attached/c',
		'root-detached/a': 'detached',
		'root-detached/b': 'detached',
		'root-detached/c': 'detached',
	},
	'attached/a': {
		'root-attached/a': 'attached/a',
		'root-attached/c': 'attached/a,c',
		'root-detached/a': 'detached',
		'root-detached/b': 'attached/a',
		'root-detached/c': 'attached/a',
	},
	'attached/a,b': {
		'root-attached/a': 'attached/b,a',
		'root-attached/c': 'attached/a,b,c',
		'root-detached/a': 'attached/b',
		'root-detached/b': 'attached/a',
		'root-detached/c': 'attached/a,b',
	},
};

describe('menu handle transition table', () => {
	describe.each(Object.keys(table) as Row[])('from %s', (row) => {
		it.each(Object.keys(table[row]) as Column[])('%s gives the listed roots and no commands', (column) => {
			const step = nextBrnMenuHandle(starts[row], columns[column]);
			expect(label(step.state)).toBe(table[row][column]);
			expect(step.commands).toEqual([]);
		});
	});

	it('is controlled by the root attached last that is still attached', () => {
		expect(brnMenuHandleRoot(starts.detached)).toBeNull();
		expect(brnMenuHandleRoot(starts['attached/a,b'])).toBe('b');
		expect(brnMenuHandleRoot(nextBrnMenuHandle(starts['attached/a,b'], columns['root-detached/b']).state)).toBe('a');
	});
});

type Opening =
	| 'by-known-trigger'
	| 'by-unknown-trigger'
	| 'unowned/with-trigger'
	| 'unowned/with-anchor'
	| 'unowned/nothing-to-position'
	| 'unowned/nothing-to-position/production'
	| 'close';

const unowned = { kind: 'unowned', triggerCount: 0, hasAnchor: false, devMode: true } as const;

const openings: { readonly [Key in Opening]: BrnMenuHandleOpening } = {
	'by-known-trigger': { kind: 'by-trigger', known: true },
	'by-unknown-trigger': { kind: 'by-trigger', known: false },
	'unowned/with-trigger': { ...unowned, triggerCount: 1 },
	'unowned/with-anchor': { ...unowned, hasAnchor: true },
	'unowned/nothing-to-position': unowned,
	'unowned/nothing-to-position/production': { ...unowned, devMode: false },
	close: { kind: 'close' },
};

const verdicts: { readonly [R in Row]: { readonly [O in Opening]: BrnMenuHandleVerdict } } = {
	detached: {
		'by-known-trigger': 'ignore',
		'by-unknown-trigger': 'ignore',
		'unowned/with-trigger': 'ignore',
		'unowned/with-anchor': 'ignore',
		'unowned/nothing-to-position': 'ignore',
		'unowned/nothing-to-position/production': 'ignore',
		close: 'ignore',
	},
	'attached/a': {
		'by-known-trigger': 'go',
		'by-unknown-trigger': 'unknown-trigger',
		'unowned/with-trigger': 'go',
		'unowned/with-anchor': 'go',
		'unowned/nothing-to-position': 'nothing-to-position',
		'unowned/nothing-to-position/production': 'go',
		close: 'go',
	},
	'attached/a,b': {
		'by-known-trigger': 'go',
		'by-unknown-trigger': 'unknown-trigger',
		'unowned/with-trigger': 'go',
		'unowned/with-anchor': 'go',
		'unowned/nothing-to-position': 'nothing-to-position',
		'unowned/nothing-to-position/production': 'go',
		close: 'go',
	},
};

describe('what an open from the menu handle does', () => {
	describe.each(Object.keys(verdicts) as Row[])('from %s', (row) => {
		it.each(Object.keys(verdicts[row]) as Opening[])('%s gives the listed verdict', (opening) => {
			expect(brnMenuHandleVerdict(starts[row], openings[opening])).toBe(verdicts[row][opening]);
		});
	});
});
