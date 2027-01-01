import { brnMenuFilterStateOf } from './brn-menu-derived';
import type { TestState } from './brn-menu-table-fixture.test';
import { afterFrom } from './brn-menu-table-fixture.test';
import { entryOf, filtered, virtually } from './brn-menu-virtual-table-fixture.test';

const menu = virtually(
	{ type: 'input-rendered', input: 'box' },
	filtered({ type: 'item-registered', entry: { ...entryOf('a', 'Apple'), opensSubmenu: true } }),
	filtered({ type: 'item-registered', entry: entryOf('c', 'Cherry') }),
	{ type: 'items-settled' },
	{ type: 'opened', input: 'keyboard' },
);

function retained(state: TestState): readonly string[] {
	const filter = brnMenuFilterStateOf(state);
	return filter.kind === 'destroyed' ? [] : filter.entries.flatMap((entry) => (entry.retained ? [entry.key] : []));
}

describe('the submenus a filterable menu keeps out of its query', () => {
	it('keeps the trigger of an open submenu', () => {
		expect(retained(afterFrom(menu, { type: 'submenu-opened', item: 'c' }))).toEqual(['c']);
	});

	it('keeps it while the submenu animates out, and lets it go once the submenu is hidden', () => {
		const opened = afterFrom(menu, { type: 'submenu-opened', item: 'c' });
		const closed = afterFrom(opened, { type: 'submenu-closed', item: 'c', by: 'escape-key', focus: 'outside' });
		expect(retained(closed)).toEqual(['c']);
		expect(retained(afterFrom(closed, { type: 'submenu-hidden', item: 'c' }))).toEqual([]);
	});

	it('keeps a submenu that animates out while a sibling opens', () => {
		const first = afterFrom(menu, { type: 'submenu-opened', item: 'c' });
		const closed = afterFrom(first, { type: 'submenu-closed', item: 'c', by: 'sibling-open', focus: 'outside' });
		const sibling = afterFrom(closed, { type: 'submenu-opened', item: 'a' });
		expect(retained(sibling)).toEqual(['a', 'c']);
		expect(retained(afterFrom(sibling, { type: 'submenu-hidden', item: 'c' }))).toEqual(['a']);
	});

	it('keeps what the model knows when the page reports an item again', () => {
		const opened = afterFrom(menu, { type: 'submenu-opened', item: 'c' });
		const read = afterFrom(opened, filtered({ type: 'item-changed', entry: entryOf('c', 'Cherries') }));
		expect(retained(read)).toEqual(['c']);
	});
});
