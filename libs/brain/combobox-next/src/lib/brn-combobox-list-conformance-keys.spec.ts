import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	ITEMS,
	ITEM_HEIGHT,
	expanded,
	expectFocusOnItem,
	expectHighlight,
	expectNoHighlight,
	expectNothingCommitted,
	focusOwner,
	fullyVisible,
	item,
	navigateTo,
	openWithKeyboard,
	openWithMouse,
	pressOnTrigger,
	renderList,
	waitForClosed,
} from './brn-combobox-list-testing.test';
import { get, settle, until } from './brn-combobox-testing.test';

const LAST = ITEMS.length - 1;

describe('ComboboxRoot.test.tsx › popupListConformanceTests › opening', () => {
	it('starts without a highlight after a pointer opening [cbx-795]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await expectNoHighlight(fixture);
		expect(focusOwner()).toBe('trigger');

		await userEvent.keyboard('{ArrowDown}');
		await expectHighlight(fixture, 0);
		await expectFocusOnItem(fixture, 0);
	});

	it.each([
		{ title: 'the first item with ArrowDown [cbx-796]', key: '{ArrowDown}', index: 0 },
		{ title: 'the last item with ArrowUp [cbx-797]', key: '{ArrowUp}', index: LAST },
	])('opens on $title', async ({ key, index }) => {
		const fixture = await renderList();
		await pressOnTrigger(fixture, key);
		await expectHighlight(fixture, index);
		await expectFocusOnItem(fixture, index);
	});

	it('scrolls the last item into view when opening with ArrowUp [cbx-798]', async () => {
		const fixture = await renderList();
		await pressOnTrigger(fixture, '{ArrowUp}');
		await until(fixture, () => {
			expect(fullyVisible(item(LAST))).toBe(true);
		});
	});

	it('opens past a disabled first item [cbx-799]', async () => {
		const fixture = await renderList((host) => {
			host.disabledItems.set(['Item 0']);
		});
		expect(await openWithKeyboard(fixture)).toBe(1);
	});

	it('starts fresh when reopened after Escape [cbx-801]', async () => {
		const fixture = await renderList();
		await navigateTo(fixture, await openWithKeyboard(fixture), 7);
		await userEvent.keyboard('{Escape}');
		await waitForClosed(fixture);
		await openWithMouse(fixture);
		await expectNoHighlight(fixture);
	});

	it.each(['{ArrowDown}', '{ArrowUp}'])('opens on the selected item with %s [cbx-802]', async (key) => {
		const fixture = await renderList((host) => {
			host.initial.set('Item 8');
		});
		await pressOnTrigger(fixture, key);
		await expectHighlight(fixture, 8);
	});

	it('marks only the selected item as selected [cbx-803]', async () => {
		const fixture = await renderList((host) => {
			host.initial.set('Item 8');
		});
		await openWithMouse(fixture);
		expect(item(8).getAttribute('aria-selected')).toBe('true');
		expect(item(2).getAttribute('aria-selected')).toBe('false');
	});

	it('reveals and highlights the selected item when opening [cbx-804]', async () => {
		const fixture = await renderList((host) => {
			host.initial.set('Item 8');
		});
		await openWithMouse(fixture);
		await until(fixture, () => {
			expect(fullyVisible(item(8))).toBe(true);
		});
		await expectHighlight(fixture, 8);
	});
});

describe('ComboboxRoot.test.tsx › popupListConformanceTests › keyboard', () => {
	it('moves the highlight one item at a time with the arrow keys [cbx-805]', async () => {
		const fixture = await renderList();
		const start = await openWithKeyboard(fixture);
		await userEvent.keyboard('{ArrowDown}');
		await expectHighlight(fixture, start + 1);
		await userEvent.keyboard('{ArrowUp}');
		await expectHighlight(fixture, start);
	});

	it('moves focus along with the highlight [cbx-806]', async () => {
		const fixture = await renderList();
		const start = await openWithKeyboard(fixture);
		await expectFocusOnItem(fixture, start);
		await userEvent.keyboard('{ArrowDown}');
		await expectFocusOnItem(fixture, start + 1);
		await userEvent.keyboard('{ArrowUp}');
		await expectFocusOnItem(fixture, start);
	});

	it.each(['{Enter}', ' '])('activates the highlighted item once with "%s" [cbx-807]', async (key) => {
		const fixture = await renderList();
		const start = await openWithKeyboard(fixture);
		await userEvent.keyboard('{ArrowDown}');
		await expectFocusOnItem(fixture, start + 1);

		await userEvent.keyboard(key);

		await waitForClosed(fixture);
		expect(fixture.componentInstance.activated).toEqual([ITEMS[start + 1]]);
		expect(fixture.componentInstance.changes).toEqual([ITEMS[start + 1]]);
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('stops on a disabled item while navigating [cbx-809]', async () => {
		const fixture = await renderList((host) => {
			host.disabledItems.set(['Item 2']);
		});
		expect(await openWithKeyboard(fixture)).toBe(0);
		await navigateTo(fixture, 0, 1);
		await userEvent.keyboard('{ArrowDown}');
		await expectHighlight(fixture, 2);
		await userEvent.keyboard('{ArrowUp}');
		await expectHighlight(fixture, 1);
	});

	it('scrolls the highlighted item into view in both directions, only as far as needed [cbx-813]', async () => {
		const fixture = await renderList();
		const start = await openWithKeyboard(fixture);
		const scroller = get('scroller');
		await navigateTo(fixture, start, 8);
		await until(fixture, () => {
			expect(fullyVisible(item(8))).toBe(true);
		});

		const scrollTop = scroller.scrollTop;
		await navigateTo(fixture, 8, 7);
		await settle(fixture);
		expect(scroller.scrollTop).toBe(scrollTop);

		await navigateTo(fixture, 7, 9);
		await until(fixture, () => {
			expect(fullyVisible(item(9))).toBe(true);
		});
		expect(scroller.scrollTop - scrollTop).toBeLessThanOrEqual(ITEM_HEIGHT + 1);

		await navigateTo(fixture, 9, 2);
		await until(fixture, () => {
			expect(fullyVisible(item(2))).toBe(true);
		});
	});

	it('prevents the default scrolling of navigation keys [cbx-816]', async () => {
		const fixture = await renderList();
		await expectFocusOnItem(fixture, await openWithKeyboard(fixture));
		for (const key of ['ArrowDown', 'ArrowUp']) {
			const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
			expect(get('trigger').dispatchEvent(event)).toBe(false);
		}
	});
});

describe('ComboboxRoot.test.tsx › popupListConformanceTests › list boundaries', () => {
	it('leaves the list past the first item [cbx-817]', async () => {
		const fixture = await renderList();
		expect(await openWithKeyboard(fixture)).toBe(0);
		await userEvent.keyboard('{ArrowUp}');
		await expectNoHighlight(fixture);
	});

	it('leaves the list past the last item [cbx-818]', async () => {
		const fixture = await renderList();
		await pressOnTrigger(fixture, '{ArrowUp}');
		await expectHighlight(fixture, LAST);
		await userEvent.keyboard('{ArrowDown}');
		await expectNoHighlight(fixture);
	});

	it('keeps a single item reachable [cbx-820]', async () => {
		const fixture = await renderList((host) => {
			host.items.set(['Item 0']);
		});
		await openWithKeyboard(fixture);
		await userEvent.keyboard('{ArrowDown}');
		await expectHighlight(fixture, -1);
		await userEvent.keyboard('{ArrowDown}');
		await expectHighlight(fixture, 0);
		await userEvent.keyboard('{Enter}');
		await waitForClosed(fixture);
		expect(fixture.componentInstance.activated).toEqual([ITEMS[0]]);
	});

	it('opens and handles keys without losing focus when the list is empty [cbx-821]', async () => {
		const fixture = await renderList((host) => {
			host.items.set([]);
		});
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(expanded()).toBe('true');
		});
		expect(focusOwner()).toBe('trigger');
		await userEvent.keyboard('{ArrowDown}{ArrowUp}{Enter}');
		await settle(fixture);
		expect(focusOwner()).toBe('trigger');
	});

	it('does not activate anything when every item is disabled [cbx-822]', async () => {
		const fixture = await renderList((host) => {
			host.disabledItems.set(ITEMS);
		});
		await pressOnTrigger(fixture, '{ArrowDown}');
		await userEvent.keyboard('{ArrowDown}{ArrowUp}{Enter}');
		await settle(fixture);
		expectNothingCommitted(fixture);
		expect(['trigger', 'item', 'popup']).toContain(focusOwner());
	});
});
