import { describe, expect, it } from 'vitest';
import {
	brnFilterContains,
	brnFilterEndsWith,
	brnFilterGroupIsHidden,
	brnFilterMatches,
	brnFilterRendered,
	brnFilterStartsWith,
} from './filter-match';
import type { BrnFilterEntry, BrnFilterGroup, BrnFilterResult, BrnFilterScore } from './filter-types';

function entry(key: string, text: string | null, rest: Partial<BrnFilterEntry<string>> = {}): BrnFilterEntry<string> {
	return { key, text, keywords: [], group: null, disabled: false, retained: false, opensSubmenu: false, ...rest };
}

const collator = new Intl.Collator('en-US', { usage: 'search', sensitivity: 'base', ignorePunctuation: true });
const contains = brnFilterContains(collator);
const lengthOfMatch: BrnFilterScore = (text, query, keywords) =>
	[text, ...keywords].some((candidate) => candidate.toLowerCase().includes(query)) ? 1 / text.length : 0;

function keysOf(result: BrnFilterResult<string>): readonly string[] | null {
	return result.kind === 'matched' ? result.keys : null;
}

describe('brnFilterContains', () => {
	it('matches locale-aware substrings without accent sensitivity [menu-784]', () => {
		expect(contains('Résumé', 'resume', [])).toBe(true);
	});

	it('matches every text for an empty query', () => {
		expect(contains('', '', [])).toBe(true);
		expect(contains('Apple', '', [])).toBe(true);
	});

	it('ignores case and punctuation, and finds the query anywhere in the text', () => {
		expect(contains('Save As…', 'save as', [])).toBe(true);
		expect(contains('Pineapple', 'APPLE', [])).toBe(true);
		expect(contains('co-operate', 'cooperate', [])).toBe(false);
	});

	it('does not match a text that lacks the query or is shorter than it', () => {
		expect(contains('Apple', 'pear', [])).toBe(false);
		expect(contains('Ap', 'apple', [])).toBe(false);
	});
});

describe('brnFilterStartsWith and brnFilterEndsWith', () => {
	it('compare only the start or the end of the text', () => {
		expect(brnFilterStartsWith(collator)('Éclair', 'ecl', [])).toBe(true);
		expect(brnFilterStartsWith(collator)('Éclair', 'clair', [])).toBe(false);
		expect(brnFilterEndsWith(collator)('Éclair', 'AIR', [])).toBe(true);
		expect(brnFilterEndsWith(collator)('Éclair', 'ecl', [])).toBe(false);
		expect(brnFilterEndsWith(collator)('air', 'eclair', [])).toBe(false);
		expect(brnFilterStartsWith(collator)('Éclair', '', [])).toBe(true);
		expect(brnFilterEndsWith(collator)('Éclair', '', [])).toBe(true);
	});
});

describe('brnFilterMatches', () => {
	const entries = [entry('a', 'Apple'), entry('b', 'Banana'), entry('c', null), entry('d', 'Date')];

	it('leaves the list unfiltered for an empty query or when filtering is off', () => {
		expect(brnFilterMatches(entries, '', { kind: 'test', test: contains })).toEqual({ kind: 'unfiltered' });
		expect(brnFilterMatches(entries, 'a', { kind: 'off' })).toEqual({ kind: 'unfiltered' });
	});

	it('keeps the matching items in list order and never an item whose text is not read yet', () => {
		expect(brnFilterMatches(entries, 'a', { kind: 'test', test: contains })).toEqual({
			kind: 'matched',
			keys: ['a', 'b', 'd'],
			sorted: false,
		});
		expect(keysOf(brnFilterMatches(entries, 'zzz', { kind: 'test', test: () => true }))).toEqual(['a', 'b', 'd']);
	});

	it('orders scored items best first, hides a score of zero and keeps list order on a tie', () => {
		const scored = [
			entry('long', 'Banana split'),
			entry('none', 'Cherry'),
			entry('short', 'Banana'),
			entry('tie', 'Ananas'),
		];
		expect(brnFilterMatches(scored, 'an', { kind: 'score', score: lengthOfMatch })).toEqual({
			kind: 'matched',
			keys: ['short', 'tie', 'long'],
			sorted: true,
		});
	});

	it('scores an item by its keywords and gives an item without text a score of zero', () => {
		const scored = [entry('a', 'Apple', { keywords: ['fruit'] }), entry('b', ''), entry('c', null)];
		expect(keysOf(brnFilterMatches(scored, 'fruit', { kind: 'score', score: lengthOfMatch }))).toEqual(['a']);
		expect(keysOf(brnFilterMatches(scored, 'x', { kind: 'score', score: () => 1 }))).toEqual(['a']);
	});

	it('puts scored items without a group first, then the groups by their best item', () => {
		const scored = [
			entry('g1-weak', 'Banana split', { group: 'one' }),
			entry('g2-best', 'Ban', { group: 'two' }),
			entry('loose', 'Banana bread loaf'),
			entry('g1-good', 'Banana', { group: 'one' }),
		];
		expect(keysOf(brnFilterMatches(scored, 'ban', { kind: 'score', score: lengthOfMatch }))).toEqual([
			'loose',
			'g2-best',
			'g1-good',
			'g1-weak',
		]);
	});
});

describe('brnFilterRendered', () => {
	const entries = [entry('a', 'Apple'), entry('s', 'Share', { retained: true }), entry('b', 'Banana')];

	it('renders every item while unfiltered, up to the limit', () => {
		expect(brnFilterRendered(entries, { kind: 'unfiltered' }, null).map((item) => item.key)).toEqual(['a', 's', 'b']);
		expect(brnFilterRendered(entries, { kind: 'unfiltered' }, 2).map((item) => item.key)).toEqual(['a', 's']);
		expect(brnFilterRendered(entries, { kind: 'unfiltered' }, 0)).toEqual([]);
	});

	it('keeps a retained item in its place although the query does not match it', () => {
		const result: BrnFilterResult<string> = { kind: 'matched', keys: ['b'], sorted: false };
		expect(brnFilterRendered(entries, result, null).map((item) => item.key)).toEqual(['s', 'b']);
	});

	it('follows the sorted order of a scored result and appends retained items', () => {
		const result: BrnFilterResult<string> = { kind: 'matched', keys: ['b', 'a'], sorted: true };
		expect(brnFilterRendered(entries, result, null).map((item) => item.key)).toEqual(['b', 'a', 's']);
	});

	it('counts the limit in matches', () => {
		const result: BrnFilterResult<string> = { kind: 'matched', keys: ['a', 'b'], sorted: false };
		const plain = [entry('a', 'Apple'), entry('x', 'Kiwi'), entry('b', 'Banana')];
		expect(brnFilterRendered(plain, result, 1).map((item) => item.key)).toEqual(['a']);
	});
});

describe('brnFilterGroupIsHidden', () => {
	const groups: readonly BrnFilterGroup[] = [
		{ key: 'outer', parent: null, retained: false },
		{ key: 'inner', parent: 'outer', retained: false },
		{ key: 'empty', parent: null, retained: false },
	];
	const entries = [entry('a', 'Apple', { group: 'inner' }), entry('b', 'Banana', { group: 'outer' })];
	const matching = (...keys: string[]): BrnFilterResult<string> => ({ kind: 'matched', keys, sorted: false });

	it('shows every group while unfiltered', () => {
		expect(brnFilterGroupIsHidden(entries, groups, { kind: 'unfiltered' }, 'outer')).toBe(false);
	});

	it('hides a group once none of its items match, and keeps a group that has no items yet', () => {
		expect(brnFilterGroupIsHidden(entries, groups, matching('b'), 'inner')).toBe(true);
		expect(brnFilterGroupIsHidden(entries, groups, matching('a'), 'inner')).toBe(false);
		expect(brnFilterGroupIsHidden(entries, groups, matching(), 'empty')).toBe(false);
	});

	it('reports a nested group upward, so a group of groups is not empty', () => {
		expect(brnFilterGroupIsHidden(entries, groups, matching('a'), 'outer')).toBe(false);
		expect(brnFilterGroupIsHidden(entries, groups, matching(), 'outer')).toBe(true);
	});

	it('keeps a group whose nested group has no items yet', () => {
		const pending: readonly BrnFilterGroup[] = [...groups, { key: 'pending', parent: 'outer', retained: false }];
		expect(brnFilterGroupIsHidden(entries, pending, matching(), 'outer')).toBe(false);
	});

	it('keeps a group while one of its items is retained', () => {
		const retained = [entry('a', 'Apple', { group: 'inner', retained: true })];
		expect(brnFilterGroupIsHidden(retained, groups, matching(), 'inner')).toBe(false);
	});

	it('ends on groups that name each other as parent', () => {
		const cycle: readonly BrnFilterGroup[] = [
			{ key: 'x', parent: 'y', retained: false },
			{ key: 'y', parent: 'x', retained: false },
		];
		expect(brnFilterGroupIsHidden([entry('a', 'Apple', { group: 'x' })], cycle, matching(), 'x')).toBe(false);
		expect(brnFilterGroupIsHidden([entry('a', 'Apple', { group: 'x' })], cycle, matching('a'), 'y')).toBe(false);
	});
});
