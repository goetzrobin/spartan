import { describe, expect, it } from 'vitest';
import { brnMenuGraceActive, brnMenuHighlightMoved } from './brn-menu-model';
import { ENTRIES, type TestEvent, after, starts } from './brn-menu-table-fixture.test';

const registered: TestEvent[] = ['a', 'b', 'c'].map((item) => ({ type: 'item-registered', item }));
const keyboardOpen: TestEvent[] = [
	...registered,
	{ type: 'opening', highlight: 'first', direction: null },
	{ type: 'rendered', open: true, entries: ENTRIES },
	{ type: 'item-focused', item: 'a' },
];

describe('where the menu highlight came from', () => {
	it('does not count the item the open itself highlighted as a move', () => {
		expect(brnMenuHighlightMoved(after(...keyboardOpen))).toBe(false);
	});

	it('counts the next item as a move, and the entry item too once the highlight has moved', () => {
		const moved = [...keyboardOpen, { type: 'item-focused', item: 'c' } as const];
		expect(brnMenuHighlightMoved(after(...moved))).toBe(true);
		expect(brnMenuHighlightMoved(after(...moved, { type: 'item-focused', item: 'a' }))).toBe(true);
	});

	it('counts the first highlight of a menu that opened without one as a move', () => {
		const pointerOpen: TestEvent[] = [
			...registered,
			{ type: 'opening', highlight: 'none', direction: null },
			{ type: 'rendered', open: true, entries: ENTRIES },
		];
		expect(brnMenuHighlightMoved(after(...pointerOpen, { type: 'item-focused', item: 'b' }))).toBe(true);
	});

	it('forgets the move and the grace once the popover has closed', () => {
		const moved = [...keyboardOpen, { type: 'item-focused', item: 'c' } as const];
		expect(brnMenuHighlightMoved(after(...moved, { type: 'closed' }))).toBe(false);
		expect(brnMenuGraceActive(starts['browsing/resting'])).toBe(true);
		expect(after(...moved, { type: 'closed' }).kind).toBe('idle');
	});
});
