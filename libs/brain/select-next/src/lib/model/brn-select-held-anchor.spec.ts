import { describe, expect, it } from 'vitest';
import { brnSelectAnchor } from './brn-select-derived';
import { after, changed, CONTEXT, entry, multiple, opened, single, type State } from './brn-select-table-fixture.test';

const ORDER = ['a', 'b', 'c', 'd'];
const anchorOf = (state: State) => (state.kind === 'destroyed' ? null : brnSelectAnchor(state, CONTEXT));

describe('the item an open popup aligns with', () => {
	it('is the selected item the popup opened on', () => {
		expect(anchorOf(opened(single('banana')))).toBe('b');
	});

	it('stays the item it opened on when that item is rendered again with the same value', () => {
		const relabelled = after(opened(single('banana')), [changed({ ...entry('b', 'Banana'), label: 'Yellow' }, ORDER)]);
		expect(anchorOf(relabelled)).toBe('b');
	});

	it('is let go once the item it opened on takes another value, so a stale value aligns with nothing', () => {
		const replaced = after(opened(single('banana')), [changed(entry('b', 'Kiwi'), ORDER)]);
		expect(replaced).toMatchObject({ kind: 'open', heldAnchor: null });
		expect(anchorOf(replaced)).toBe(null);
	});

	it('moves to the item that now has the selected value, when another item takes it', () => {
		const swapped = after(opened(single('banana')), [
			changed(entry('b', 'Kiwi'), ORDER),
			changed(entry('c', 'Banana'), ORDER),
		]);
		expect(anchorOf(swapped)).toBe('c');
	});

	it('follows the same rule for a multiple select', () => {
		const replaced = after(opened(multiple('banana')), [changed(entry('b', 'Kiwi'), ORDER)]);
		expect(anchorOf(replaced)).toBe(null);
	});
});
