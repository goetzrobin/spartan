import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	ITEMS,
	expanded,
	expectFocusOnItem,
	expectHighlight,
	expectNoHighlight,
	expectNothingCommitted,
	focusOwner,
	highlightedIndex,
	hoverItem,
	item,
	navigateTo,
	openWithKeyboard,
	openWithMouse,
	renderList,
	waitForClosed,
} from './brn-combobox-list-testing.test';
import { get, settle } from './brn-combobox-testing.test';

function leave(target: Element, pointerType: 'mouse' | 'touch', relatedTarget: EventTarget | null): void {
	target.dispatchEvent(new PointerEvent('pointerleave', { pointerType, relatedTarget }));
}

describe('ComboboxRoot.test.tsx › popupListConformanceTests › pointer', () => {
	it('highlights and focuses the hovered item [cbx-783]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await hoverItem(fixture, 2);
		await expectFocusOnItem(fixture, 2);
	});

	it('clears the highlight when the pointer leaves the list without leaving focus on an item [cbx-784]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await hoverItem(fixture, 1);

		await userEvent.hover(get('after'));

		await expectNoHighlight(fixture);
		expect(focusOwner()).toBe('trigger');
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expectNothingCommitted(fixture);
	});

	it('continues keyboard navigation from the hovered item [cbx-785]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await hoverItem(fixture, 4);
		await userEvent.keyboard('{ArrowDown}');
		await expectHighlight(fixture, 5);
		await expectFocusOnItem(fixture, 5);
	});

	it('activates the hovered item with Enter [cbx-786]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await hoverItem(fixture, 6);
		await expectFocusOnItem(fixture, 6);

		await userEvent.keyboard('{Enter}');

		await waitForClosed(fixture);
		expect(fixture.componentInstance.activated).toEqual([ITEMS[6]]);
		expect(fixture.componentInstance.changes).toEqual([ITEMS[6]]);
	});

	it('lets the pointer take the highlight back after keyboard navigation [cbx-787]', async () => {
		const fixture = await renderList();
		await navigateTo(fixture, await openWithKeyboard(fixture), 3);
		await hoverItem(fixture, 1);
		await expectFocusOnItem(fixture, 1);
	});

	it('keeps the highlight when a touch scroll starts on the highlighted item [cbx-788]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await hoverItem(fixture, 2);

		const touched = item(2);
		touched.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
		touched.dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'touch', bubbles: true }));
		leave(touched, 'touch', get('after'));
		await settle(fixture);

		expect(highlightedIndex()).toBe(2);
	});

	it('keeps the highlight when the pointer moves straight onto content inside another item [cbx-789]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await hoverItem(fixture, 1);

		const nextItemContent = item(2).firstElementChild;
		expect(nextItemContent).toBeInstanceOf(HTMLElement);
		leave(item(1), 'mouse', nextItemContent);
		await settle(fixture);

		expect(highlightedIndex()).toBe(1);
	});

	it('clears the highlight when the pointer leaves an item to outside the document [cbx-790]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await hoverItem(fixture, 1);
		leave(item(1), 'mouse', null);
		await settle(fixture);
		expect(highlightedIndex()).toBe(-1);
	});

	it('does not activate a disabled item [cbx-791]', async () => {
		const fixture = await renderList((host) => {
			host.disabledItems.set(['Item 1']);
		});
		await openWithMouse(fixture);
		expect(item(1).getAttribute('aria-disabled')).toBe('true');

		await userEvent.hover(item(1), { force: true });
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expectNothingCommitted(fixture);

		await userEvent.click(item(1), { force: true });
		await settle(fixture);
		expectNothingCommitted(fixture);
		expect(expanded()).toBe('true');
		expect(item(1).hasAttribute('data-selected')).toBe(false);

		await userEvent.click(item(2));
		expect(fixture.componentInstance.activated).toEqual([ITEMS[2]]);
		expect(fixture.componentInstance.changes).toEqual([ITEMS[2]]);
	});

	it('ignores right clicks on the trigger and on items [cbx-792]', async () => {
		const fixture = await renderList();
		await userEvent.click(get('trigger'), { button: 'right' });
		await settle(fixture);
		expect(expanded()).toBe('false');

		await openWithMouse(fixture);
		await userEvent.click(item(2), { button: 'right' });
		await settle(fixture);

		expect(expanded()).toBe('true');
		expectNothingCommitted(fixture);
	});

	it('keeps the keyboard highlight while the list scrolls under a resting pointer [cbx-793]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		await hoverItem(fixture, 1);
		await navigateTo(fixture, 1, 9);
		await settle(fixture);
		expect(highlightedIndex()).toBe(9);
	});

	it('does not scroll the list when hovering a partially visible item at either edge [cbx-794]', async () => {
		const fixture = await renderList();
		await openWithMouse(fixture);
		const scroller = get('scroller');
		expect(scroller.scrollTop).toBe(0);

		await userEvent.hover(item(3), { position: { x: 10, y: 5 } });
		await expectHighlight(fixture, 3);
		await settle(fixture);
		expect(scroller.scrollTop).toBe(0);

		scroller.scrollTop = 45;
		await settle(fixture);
		await userEvent.hover(item(1), { position: { x: 10, y: 25 } });
		await expectHighlight(fixture, 1);
		await settle(fixture);
		expect(scroller.scrollTop).toBe(45);
	});
});
