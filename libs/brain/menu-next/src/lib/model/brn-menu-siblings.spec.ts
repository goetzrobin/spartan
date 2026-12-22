import { describe, expect, it } from 'vitest';
import {
	after,
	context,
	ENTRIES,
	INSIDE,
	INSIDE_NEXT,
	type TestEvent,
	type TestState,
} from './brn-menu-table-fixture.test';
import { nextBrnMenuState } from './brn-menu-update';

const browsing: TestEvent[] = [
	...['a', 'b', 'c'].map((item): TestEvent => ({ type: 'item-registered', item })),
	{ type: 'opening', highlight: 'none' },
	{ type: 'rendered', open: true, focus: 'outside', entries: ENTRIES },
	{ type: 'item-focused', item: 'c' },
];
const send = (state: TestState, event: TestEvent) => nextBrnMenuState(state, event, context);
const moved = (item: string | null): TestEvent => ({ type: 'pointer-moved', point: INSIDE, item, focusable: false });
const focused = (item: string): TestEvent => ({ type: 'item-focused', item });

describe('the cause a menu gives the items it unhighlights', () => {
	it('names the pointer on a sibling when the pointer moved onto the item that takes the highlight [menu-515]', () => {
		const over = send(after(...browsing), moved('a')).state;
		expect(send(over, focused('a')).commands).toEqual([
			{ type: 'items-unhighlighted', items: ['b', 'c'], cause: 'pointer-on-sibling' },
		]);
	});

	it('names a move away when the highlight moves without the pointer on the item', () => {
		expect(send(after(...browsing), focused('a')).commands).toEqual([
			{ type: 'items-unhighlighted', items: ['b', 'c'], cause: 'moved-away' },
		]);
	});

	it('names a move away when the keyboard moves the highlight off the item under the pointer', () => {
		const over = send(after(...browsing), moved('a')).state;
		expect(send(over, focused('b')).commands).toEqual([
			{ type: 'items-unhighlighted', items: ['a', 'c'], cause: 'moved-away' },
		]);
	});

	it('records the item under the pointer once per change, and forgets it on the popup surface', () => {
		const first = send(after(...browsing), moved('a'));
		expect(first.state).toMatchObject({ motion: { kind: 'moved', over: 'a' } });
		expect(send(first.state, moved('a')).state).toEqual(first.state);
		const surface: TestEvent = { type: 'pointer-moved', point: INSIDE_NEXT, item: null, focusable: false };
		expect(send(first.state, surface).state).toMatchObject({ motion: { kind: 'moved', over: null } });
	});

	it.each([
		{ name: 'leaves the item', gone: { type: 'pointer-left-item', item: 'a', toItem: false, submenuOpen: false } },
		{ name: 'leaves the popup', gone: { type: 'popup-pointer-left' } },
	] as const)('names a move away for an item the pointer was over once the pointer $name', ({ gone }) => {
		const left = send(send(after(...browsing), moved('a')).state, gone).state;
		expect(left).toMatchObject({ motion: { kind: 'moved', over: null } });
		expect(send(left, focused('a')).commands).toEqual([
			{ type: 'items-unhighlighted', items: ['b', 'c'], cause: 'moved-away' },
		]);
	});

	it('names a move away when the keyboard brings the highlight back to the item under the pointer', () => {
		const over = send(after(...browsing), moved('a')).state;
		const keyed = send(over, { type: 'key-moved', move: 'next', entries: ENTRIES }).state;
		expect(keyed).toMatchObject({ motion: { kind: 'moved', over: null } });
		expect(send(keyed, focused('a')).commands).toEqual([
			{ type: 'items-unhighlighted', items: ['b', 'c'], cause: 'moved-away' },
		]);
	});
});
