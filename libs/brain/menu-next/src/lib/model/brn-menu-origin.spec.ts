import { describe, expect, it } from 'vitest';
import { brnMenuGraceActive, brnMenuHighlightMoved } from './brn-menu-model';
import { ENTRIES, type TestEvent, after, context, starts } from './brn-menu-table-fixture.test';
import { nextBrnMenuState } from './brn-menu-update';

const registered: TestEvent[] = ['a', 'b', 'c'].map((item) => ({ type: 'item-registered', item }));
const keyboardOpen: TestEvent[] = [
	...registered,
	{ type: 'opening', highlight: 'first' },
	{ type: 'rendered', open: true, entries: ENTRIES },
	{ type: 'item-focused', item: 'a', by: 'other' },
];

describe('where the menu highlight came from', () => {
	it('does not count the item the open itself highlighted as a move', () => {
		expect(brnMenuHighlightMoved(after(...keyboardOpen))).toBe(false);
	});

	it('counts the next item as a move, and the entry item too once the highlight has moved', () => {
		const moved = [...keyboardOpen, { type: 'item-focused', item: 'c', by: 'other' } as const];
		expect(brnMenuHighlightMoved(after(...moved))).toBe(true);
		expect(brnMenuHighlightMoved(after(...moved, { type: 'item-focused', item: 'a', by: 'other' }))).toBe(true);
	});

	it('counts the first highlight of a menu that opened without one as a move', () => {
		const pointerOpen: TestEvent[] = [
			...registered,
			{ type: 'opening', highlight: 'none' },
			{ type: 'rendered', open: true, entries: ENTRIES },
		];
		expect(brnMenuHighlightMoved(after(...pointerOpen, { type: 'item-focused', item: 'b', by: 'other' }))).toBe(true);
	});

	it('tells no item that it lost the highlight when the open itself placed it', () => {
		const opened = after(...keyboardOpen.slice(0, -1));
		expect(nextBrnMenuState(opened, { type: 'item-focused', item: 'a', by: 'other' }, context).commands).toEqual([]);
	});

	it('tells every other item that it lost the highlight when the highlight moves', () => {
		const step = nextBrnMenuState(after(...keyboardOpen), { type: 'item-focused', item: 'c', by: 'other' }, context);
		expect(step.commands).toEqual([{ type: 'items-unhighlighted', items: ['a', 'b'], cause: 'moved-away' }]);
	});

	it('forgets the move and the grace once the popover has closed', () => {
		const moved = [...keyboardOpen, { type: 'item-focused', item: 'c', by: 'other' } as const];
		expect(brnMenuHighlightMoved(after(...moved, { type: 'closed' }))).toBe(false);
		expect(brnMenuGraceActive(starts['browsing/resting'])).toBe(true);
		expect(after(...moved, { type: 'closed' }).kind).toBe('idle');
	});
});
