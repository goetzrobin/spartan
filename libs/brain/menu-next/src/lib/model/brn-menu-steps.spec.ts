import { describe, expect, it } from 'vitest';
import {
	type BrnMenuContext,
	type BrnMenuEntry,
	brnMenuDirection,
	brnMenuHighlighted,
	brnMenuIsTyping,
	brnMenuItems,
	brnMenuPending,
} from './brn-menu-model';
import { ENTRIES, type Item, type TestEvent, type TestState, after, context } from './brn-menu-table-fixture.test';
import { nextBrnMenuState } from './brn-menu-update';

const registered: TestEvent[] = ['a', 'b', 'c'].map((item) => ({ type: 'item-registered', item }));

function opened(highlight: 'first' | 'last' | 'none', ...then: TestEvent[]): TestState {
	return after(...registered, { type: 'opening', highlight }, ...then);
}

function rendered(entries: readonly BrnMenuEntry<Item>[] = ENTRIES, open = true): TestEvent {
	return { type: 'rendered', open, entries };
}

function send(state: TestState, event: TestEvent, override: Partial<BrnMenuContext> = {}) {
	return nextBrnMenuState(state, event, { ...context, ...override });
}

const entry = (item: Item, focusability: BrnMenuEntry<Item>['focusability'], label: string): BrnMenuEntry<Item> => ({
	item,
	focusability,
	label,
});

describe('pending highlight on open', () => {
	it('holds the requested edge until the popup has rendered', () => {
		const state = opened('first');
		expect(brnMenuPending(state)).toBe('first');
		expect(send(state, { type: 'popup-mounted', direction: null }).commands).toEqual([{ type: 'await-render' }]);
		expect(brnMenuPending(send(state, { type: 'popup-mounted', direction: null }).state)).toBe('first');
	});

	it('focuses the first reachable item after render and reveals it', () => {
		const step = send(opened('first'), rendered());
		expect(step.state.kind).toBe('browsing');
		expect(step.commands).toEqual([{ type: 'focus-item', item: 'a', scroll: 'reveal' }]);
	});

	it('focuses the last reachable item after render', () => {
		expect(send(opened('last'), rendered()).commands).toEqual([{ type: 'focus-item', item: 'c', scroll: 'reveal' }]);
	});

	it('focuses the popup when no item is reachable on entry', () => {
		const entries = [entry('a', 'aria-disabled', 'Apple'), entry('b', 'native-disabled', 'Banana')];
		expect(send(opened('first'), rendered(entries)).commands).toEqual([{ type: 'focus-popup', when: 'focus-outside' }]);
	});

	it('highlights nothing when opened without a highlight and nothing is highlighted', () => {
		const state = after(...registered, { type: 'popup-mounted', direction: null });
		expect(brnMenuPending(state)).toBe('none');
		expect(send(state, rendered()).commands).toEqual([]);
	});

	it('moves focus to the popup when opened without a highlight while an item is highlighted', () => {
		const state = opened('none', { type: 'item-focused', item: 'b' });
		expect(send(state, rendered()).commands).toEqual([{ type: 'focus-popup', when: 'always' }]);
	});

	it('drops the pending highlight when the menu has closed by the time it rendered', () => {
		const step = send(opened('first'), rendered(ENTRIES, false));
		expect(step.state.kind).toBe('idle');
		expect(step.commands).toEqual([]);
	});

	it('keeps an explicit pending edge when the popup mounts after the request', () => {
		const state = opened('last', { type: 'popup-mounted', direction: null });
		expect(send(state, rendered()).commands).toEqual([{ type: 'focus-item', item: 'c', scroll: 'reveal' }]);
	});

	it('takes the direction from the mounted popup and keeps it when the popup has none', () => {
		const rtl = after(...registered, { type: 'popup-mounted', direction: 'rtl' });
		expect(brnMenuDirection(rtl)).toBe('rtl');
		expect(brnMenuDirection(send(rtl, { type: 'opening', highlight: 'first' }).state)).toBe('rtl');
		expect(brnMenuDirection(send(rtl, { type: 'popup-mounted', direction: null }).state)).toBe('rtl');
		expect(brnMenuDirection(send(rtl, { type: 'popup-mounted', direction: 'ltr' }).state)).toBe('ltr');
	});
});

describe('entry index', () => {
	it('skips aria-disabled items when entering from either edge', () => {
		const entries = [entry('a', 'aria-disabled', 'A'), entry('b', 'enabled', 'B'), entry('c', 'aria-disabled', 'C')];
		expect(send(opened('first'), rendered(entries)).commands).toEqual([
			{ type: 'focus-item', item: 'b', scroll: 'reveal' },
		]);
		expect(send(opened('last'), rendered(entries)).commands).toEqual([
			{ type: 'focus-item', item: 'b', scroll: 'reveal' },
		]);
	});
});

describe('move with loop and skip-disabled', () => {
	const at = (item: Item): TestState => opened('first', rendered(), { type: 'item-focused', item });
	const move = (state: TestState, direction: 'next' | 'previous' | 'first' | 'last', override = {}) =>
		send(state, { type: 'key-moved', move: direction, entries: ENTRIES }, override).commands;

	it('moves to the next item, aria-disabled items included', () => {
		expect(move(at('a'), 'next')).toEqual([{ type: 'focus-item', item: 'b', scroll: 'reveal' }]);
	});

	it('skips aria-disabled items when skipDisabled is on', () => {
		expect(move(at('a'), 'next', { skipDisabled: true })).toEqual([
			{ type: 'focus-item', item: 'c', scroll: 'reveal' },
		]);
	});

	it('wraps at the end when loopFocus is on, and stays when it is off', () => {
		expect(move(at('c'), 'next')).toEqual([{ type: 'focus-item', item: 'a', scroll: 'reveal' }]);
		expect(move(at('c'), 'next', { loopFocus: false })).toEqual([{ type: 'focus-item', item: 'c', scroll: 'reveal' }]);
	});

	it('goes to the first and last items', () => {
		expect(move(at('b'), 'first')).toEqual([{ type: 'focus-item', item: 'a', scroll: 'reveal' }]);
		expect(move(at('b'), 'last')).toEqual([{ type: 'focus-item', item: 'c', scroll: 'reveal' }]);
	});

	it('starts from the first item when nothing is highlighted', () => {
		expect(move(opened('none', rendered()), 'next')).toEqual([{ type: 'focus-item', item: 'a', scroll: 'reveal' }]);
	});

	it('never moves to a natively disabled item', () => {
		const entries = [entry('a', 'enabled', 'A'), entry('b', 'native-disabled', 'B')];
		const step = send(at('a'), { type: 'key-moved', move: 'next', entries }, { loopFocus: false });
		expect(step.commands).toEqual([{ type: 'focus-item', item: 'a', scroll: 'reveal' }]);
	});

	it('does nothing while the menu is disabled', () => {
		expect(move(at('a'), 'next', { disabled: true })).toEqual([]);
	});

	it('scrolls an arrow move only as far as the item needs, as Base UI does, never as the browser focuses', () => {
		for (const direction of ['next', 'previous', 'first', 'last'] as const) {
			for (const command of move(at('b'), direction)) expect(command).toMatchObject({ scroll: 'reveal' });
		}
	});

	it('does not change the highlight itself: the focus event does', () => {
		expect(brnMenuHighlighted(send(at('a'), { type: 'key-moved', move: 'next', entries: ENTRIES }).state)).toBe('a');
	});
});

describe('typeahead with idle reset on open', () => {
	const typed = (key: string, at: number): TestEvent => ({ type: 'typed', key, at, entries: ENTRIES });

	it('focuses the item whose label starts with the typed text', () => {
		expect(send(opened('none', rendered()), typed('c', 10)).commands).toEqual([
			{ type: 'focus-item', item: 'c', scroll: 'reveal' },
		]);
	});

	it('reports typing until 500 ms after the last key, measured by the event time', () => {
		const state = send(opened('none', rendered()), typed('c', 10)).state;
		expect(brnMenuIsTyping(state, 510)).toBe(true);
		expect(brnMenuIsTyping(state, 511)).toBe(false);
	});

	it('starts over after an open renders, even inside the typing window', () => {
		const typing = send(opened('none', rendered()), typed('c', 10)).state;
		const reopened = send(send(typing, { type: 'opening', highlight: 'none' }).state, rendered()).state;
		expect(brnMenuIsTyping(reopened, 20)).toBe(false);
	});

	it('starts over on a second render of an open menu', () => {
		const typing = send(opened('none', rendered()), typed('c', 10)).state;
		expect(brnMenuIsTyping(send(typing, rendered()).state, 20)).toBe(false);
	});

	it('skips natively disabled items but matches aria-disabled ones', () => {
		const entries = [entry('a', 'native-disabled', 'Bad'), entry('b', 'aria-disabled', 'Bold')];
		const step = send(opened('none', rendered()), { type: 'typed', key: 'b', at: 10, entries });
		expect(step.commands).toEqual([{ type: 'focus-item', item: 'b', scroll: 'reveal' }]);
	});

	it('ignores keys while the menu is disabled or before it has rendered', () => {
		expect(send(opened('none', rendered()), typed('c', 10), { disabled: true }).commands).toEqual([]);
		expect(send(opened('none'), typed('c', 10)).commands).toEqual([]);
	});
});

describe('highlight set and clear', () => {
	it('highlights the item that received focus', () => {
		expect(brnMenuHighlighted(opened('none', { type: 'item-focused', item: 'b' }))).toBe('b');
	});

	it('clears the highlight when the highlighted item blurs, not when another item does', () => {
		const state = opened('none', { type: 'item-focused', item: 'b' });
		expect(brnMenuHighlighted(send(state, { type: 'item-blurred', item: 'a' }).state)).toBe('b');
		expect(brnMenuHighlighted(send(state, { type: 'item-blurred', item: 'b' }).state)).toBeNull();
	});

	it('clears the highlight when the highlighted item unregisters and forgets the item', () => {
		const state = send(opened('none', { type: 'item-focused', item: 'b' }), {
			type: 'item-unregistered',
			item: 'b',
		}).state;
		expect(brnMenuHighlighted(state)).toBeNull();
		expect(brnMenuItems(state)).toEqual(['a', 'c']);
	});

	it('keeps items in registration order', () => {
		expect(brnMenuItems(after(...registered, { type: 'item-registered', item: '0' }))).toEqual(['a', 'b', 'c', '0']);
	});

	it('focuses the popup when the pointer leaves the highlighted item for no other item', () => {
		const state = opened('none', rendered(), { type: 'item-focused', item: 'b' });
		const leave = (toItem: boolean, submenuOpen: boolean): TestEvent => ({
			type: 'pointer-left-item',
			item: 'b',
			toItem,
			submenuOpen,
		});
		expect(send(state, leave(false, false)).commands).toEqual([{ type: 'focus-popup', when: 'always' }]);
		expect(send(state, leave(true, false)).commands).toEqual([]);
		expect(send(state, leave(false, true)).commands).toEqual([]);
	});
});

describe('pointer entry rest', () => {
	const point = { x: 1, y: 1 };

	it('rests an item once when an immediate entry follows a deferred one and the pointer then moves', () => {
		const browsing = opened('none', rendered());
		const deferred = send(browsing, { type: 'pointer-entered', point, item: 'b', hover: 'delayed' }).state;
		const entered = send(deferred, { type: 'pointer-entered', point, item: 'b', hover: 'immediate' });
		expect(entered.commands).toEqual([{ type: 'item-rested', item: 'b' }]);
		const moved = send(entered.state, { type: 'pointer-moved', point, item: 'b', focusable: false });
		expect(moved.commands.filter((command) => command.type === 'item-rested')).toEqual([]);
	});
});
