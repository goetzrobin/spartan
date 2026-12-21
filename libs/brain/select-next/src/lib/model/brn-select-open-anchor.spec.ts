import { describe, expect, it } from 'vitest';
import { brnSelectHighlightedKey } from './brn-select-derived';
import type { BrnSelectEvent } from './brn-select-model';
import { added, after, type Context, entry, listed, single } from './brn-select-table-fixture.test';

type Event = BrnSelectEvent<string, string, unknown, unknown, unknown, string>;

const ARROWS: Partial<Context> = { openInput: 'keyboard', openAction: 'list-navigation' };
const ACTIVATE: Partial<Context> = { openInput: 'keyboard', openAction: 'activate' };
const DISABLED_ENDS = [entry('a', 'Apple', true), entry('b', 'Banana'), entry('c', 'Cherry'), entry('d', 'Date', true)];

function arrow(key: 'ArrowDown' | 'ArrowUp'): Event {
	return { type: 'key-pressed', press: { on: { kind: 'trigger' }, key, modifiers: [], at: 1000 }, cause: 'keydown' };
}

describe('select/root useListNavigation focusItemOnOpen: the opening highlight skips disabled items', () => {
	it('opens on the first enabled item with ArrowDown when the first item is disabled', () => {
		const state = after(listed(single(null), DISABLED_ENDS), [arrow('ArrowDown'), { type: 'popup-opened' }], ARROWS);
		expect(brnSelectHighlightedKey(state)).toBe('b');
	});

	it('opens on the last enabled item with ArrowUp when the last item is disabled', () => {
		const state = after(listed(single(null), DISABLED_ENDS), [arrow('ArrowUp'), { type: 'popup-opened' }], ARROWS);
		expect(brnSelectHighlightedKey(state)).toBe('c');
	});

	it('opens on the first enabled item with Enter when the first item is disabled', () => {
		const state = after(listed(single(null), DISABLED_ENDS), [{ type: 'popup-opened' }], ACTIVATE);
		expect(brnSelectHighlightedKey(state)).toBe('b');
	});

	it('re-anchors past a disabled item that mounts first while the popup is anchored', () => {
		const empty = after(listed(single(null), []), [arrow('ArrowDown'), { type: 'popup-opened' }], ARROWS);
		const state = after(empty, [added(entry('a', 'Apple', true)), added(entry('b', 'Banana'), ['a', 'b'])], ARROWS);
		expect(brnSelectHighlightedKey(state)).toBe('b');
	});
});
