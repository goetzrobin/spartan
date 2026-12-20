import { describe, expect, it } from 'vitest';
import { nextBrnMenuState } from './brn-menu-steps';
import { after, context, ENTRIES, INSIDE, type TestEvent, type TestState } from './brn-menu-table-fixture.test';

const browsing: TestEvent[] = [
	...['a', 'b', 'c'].map((item): TestEvent => ({ type: 'item-registered', item })),
	{ type: 'opening', highlight: 'none' },
	{ type: 'rendered', open: true, entries: ENTRIES },
	{ type: 'item-focused', item: 'c' },
];
const send = (state: TestState, event: TestEvent) => nextBrnMenuState(state, event, context);
const moved = (item: string | null): TestEvent => ({ type: 'pointer-moved', point: INSIDE, item });

describe('a pointer that moves onto an item of an open menu', () => {
	it('tells every other item that a sibling was hovered, so their submenus close [menu-515]', () => {
		expect(send(after(...browsing), moved('a')).commands).toEqual([{ type: 'siblings-hovered', items: ['b', 'c'] }]);
	});

	it('tells nobody when the item is already highlighted', () => {
		expect(send(after(...browsing), moved('c')).commands).toEqual([]);
	});

	it('tells nobody when the pointer is over no item', () => {
		expect(send(after(...browsing), moved(null)).commands).toEqual([]);
	});

	it('tells nobody while the menu is closed', () => {
		const closed = after(...['a', 'b', 'c'].map((item): TestEvent => ({ type: 'item-registered', item })));
		expect(send(closed, moved('a')).commands).toEqual([]);
	});
});
