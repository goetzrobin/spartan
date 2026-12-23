import {
	BRN_LIST_NO_HIGHLIGHT,
	brnListAnchored,
	brnListHighlightAt,
	brnListHighlightHolds,
	brnListHighlightIndex,
	brnListHighlightOf,
	brnListNextIndex,
	brnListPageIndex,
	brnListSameHighlight,
} from './list-highlight';

const stops = [
	{ key: 'a', disabled: false },
	{ key: 'b', disabled: true },
	{ key: 'c', disabled: false },
];
const stay = { loopFocus: false, allowEscape: false, skipDisabled: false };

describe(brnListHighlightAt.name, () => {
	it('highlights the item at an index and nothing outside the list', () => {
		expect(brnListHighlightAt(stops, 1, 'keyboard')).toEqual({ kind: 'item', key: 'b', index: 1, reason: 'keyboard' });
		expect(brnListHighlightAt(stops, 3, 'keyboard')).toBe(BRN_LIST_NO_HIGHLIGHT);
		expect(brnListHighlightAt(stops, -1, 'keyboard')).toBe(BRN_LIST_NO_HIGHLIGHT);
	});
});

describe(brnListHighlightOf.name, () => {
	it('finds an item by its key', () => {
		expect(brnListHighlightOf(stops, 'c', 'pointer')).toEqual({ kind: 'item', key: 'c', index: 2, reason: 'pointer' });
		expect(brnListHighlightOf(stops, 'x', 'pointer')).toBe(BRN_LIST_NO_HIGHLIGHT);
	});
});

describe(brnListHighlightHolds.name, () => {
	it('holds only while the key still sits at its index', () => {
		const highlight = brnListHighlightOf(stops, 'c', 'none');
		expect(brnListHighlightHolds(stops, highlight)).toBe(true);
		expect(brnListHighlightHolds(stops.slice(1), highlight)).toBe(false);
		expect(brnListHighlightHolds(stops, BRN_LIST_NO_HIGHLIGHT)).toBe(false);
		expect(brnListHighlightIndex(highlight)).toBe(2);
		expect(brnListHighlightIndex(BRN_LIST_NO_HIGHLIGHT)).toBe(-1);
	});
});

describe(brnListNextIndex.name, () => {
	it('stops at the ends of a list that does not loop', () => {
		expect(brnListNextIndex(stops, 2, 'next', stay)).toBe(2);
		expect(brnListNextIndex(stops, 0, 'previous', stay)).toBe(0);
		expect(brnListNextIndex(stops, 0, 'next', stay)).toBe(1);
	});

	it('enters from outside at the near end', () => {
		expect(brnListNextIndex(stops, -1, 'next', stay)).toBe(0);
		expect(brnListNextIndex(stops, -1, 'previous', stay)).toBe(2);
		expect(brnListNextIndex([], -1, 'next', stay)).toBe(-1);
	});

	it('skips disabled items only when asked to', () => {
		expect(brnListNextIndex(stops, 0, 'next', { ...stay, skipDisabled: true })).toBe(2);
		expect(brnListNextIndex(stops, 2, 'previous', { ...stay, skipDisabled: true })).toBe(0);
	});

	it('wraps a looping list, or leaves it when escaping is allowed', () => {
		expect(brnListNextIndex(stops, 2, 'next', { ...stay, loopFocus: true })).toBe(0);
		expect(brnListNextIndex(stops, 0, 'previous', { ...stay, loopFocus: true })).toBe(2);
		expect(brnListNextIndex(stops, 2, 'next', { ...stay, loopFocus: true, allowEscape: true })).toBe(-1);
	});

	it('goes to the first and the last reachable item', () => {
		expect(brnListNextIndex(stops, 1, 'first', stay)).toBe(0);
		expect(brnListNextIndex(stops, 0, 'last', stay)).toBe(2);
	});
});

describe(brnListPageIndex.name, () => {
	const at = (...disabled: readonly number[]) =>
		Array.from({ length: 8 }, (_, index) => ({ key: index, disabled: disabled.includes(index) }));

	it.each([
		{ from: 1, by: 3, to: 4 },
		{ from: 6, by: 3, to: 7 },
		{ from: 6, by: -3, to: 3 },
		{ from: 1, by: -3, to: 0 },
		{ from: -1, by: 3, to: 2 },
		{ from: -1, by: -3, to: 0 },
	])('goes from $from by $by to $to, and never past an end', ({ from, by, to }) => {
		expect(brnListPageIndex(at(), from, by, false)).toBe(to);
	});

	it.each([
		{ from: 1, by: 3, disabled: [4], to: 3 },
		{ from: 6, by: -3, disabled: [3], to: 4 },
		{ from: 0, by: 3, disabled: [0, 1, 2, 3], to: 4 },
		{ from: 7, by: -3, disabled: [4, 5, 6, 7], to: 3 },
		{ from: 1, by: 3, disabled: [0, 1, 2, 3, 4, 5, 6, 7], to: -1 },
	])('goes from $from by $by to the enabled item $to with $disabled disabled', ({ from, by, disabled, to }) => {
		expect(brnListPageIndex(at(...disabled), from, by, true)).toBe(to);
		expect(brnListPageIndex(at(...disabled), from, by, false)).toBe(from + by);
	});

	it('finds nothing in an empty list', () => {
		expect(brnListPageIndex([], -1, 3, false)).toBe(-1);
		expect(brnListPageIndex([], -1, -3, true)).toBe(-1);
	});
});

describe(brnListAnchored.name, () => {
	const current = brnListHighlightOf(stops, 'b', 'pointer');

	it('keeps the current highlight without an anchor or when the anchored item is gone', () => {
		expect(brnListAnchored(stops, { kind: 'none' }, current, false)).toBe(current);
		expect(brnListAnchored(stops, { kind: 'item', key: 'x' }, current, false)).toBe(current);
	});

	it('moves to the anchored end or item', () => {
		expect(brnListAnchored(stops, { kind: 'first' }, current, false)).toMatchObject({ key: 'a', reason: 'keyboard' });
		expect(brnListAnchored(stops, { kind: 'last' }, current, false)).toMatchObject({ key: 'c', reason: 'keyboard' });
		expect(brnListAnchored(stops, { kind: 'item', key: 'c' }, current, false)).toMatchObject({
			key: 'c',
			reason: 'none',
		});
	});
});

describe(brnListSameHighlight.name, () => {
	it('compares highlights by key', () => {
		expect(
			brnListSameHighlight(brnListHighlightOf(stops, 'a', 'none'), brnListHighlightOf(stops, 'a', 'pointer')),
		).toBe(true);
		expect(brnListSameHighlight(brnListHighlightOf(stops, 'a', 'none'), BRN_LIST_NO_HIGHLIGHT)).toBe(false);
		expect(brnListSameHighlight(BRN_LIST_NO_HIGHLIGHT, BRN_LIST_NO_HIGHLIGHT)).toBe(true);
	});
});
