import type { ComponentFixture } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import {
	type FilterMenuHost,
	activeItem,
	field,
	press,
	renderFilterMenu,
	shownItems,
} from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

describe('focus in a filterable menu', () => {
	let fixture: ComponentFixture<FilterMenuHost>;

	afterEach(() => {
		fixture.destroy();
	});

	const renderClosed = async (setUp: (host: FilterMenuHost) => void = () => undefined) => {
		fixture = await renderFilterMenu((host) => {
			host.defaultOpen.set(false);
			host.items.set(['Unavailable', 'Rename', 'Delete']);
			host.disabledItems.set(['Unavailable']);
			setUp(host);
		});
	};

	async function openWithKey(key: string): Promise<void> {
		get('trigger').focus();
		await userEvent.keyboard(key);
		await until(fixture, () => expect(focused()).toBe('input'));
		await settle(fixture);
	}

	describe('on open', () => {
		it('highlights the first enabled action and keeps the input in the arrow loop [menu-152, menu-196]', async () => {
			await renderClosed();
			await openWithKey('{Enter}');
			expect(activeItem()).toBe('Rename');
			expect(field().hasAttribute('data-highlighted')).toBe(false);
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Delete');
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBeNull();
			expect(field().hasAttribute('data-highlighted')).toBe(true);
			await press(fixture, '{ArrowUp}');
			expect(activeItem()).toBe('Delete');
			await press(fixture, '{ArrowUp}{ArrowUp}{ArrowUp}');
			expect(activeItem()).toBeNull();
			expect(focused()).toBe('input');
		});

		it.each([
			{ key: '{ArrowDown}', position: 'first', name: 'Rename' },
			{ key: '{ArrowUp}', position: 'last', name: 'Delete' },
		])('highlights the $position enabled action when $key opens the menu [menu-153]', async ({ key, name }) => {
			await renderClosed();
			await openWithKey(key);
			expect(activeItem()).toBe(name);
		});

		it('clears the initial highlight when typing and permits an empty result [menu-154]', async () => {
			await renderClosed();
			await openWithKey('{Enter}');
			await press(fixture, 'Del');
			expect(field().value).toBe('Del');
			expect(activeItem()).toBeNull();
			expect(shownItems()).toEqual(['Delete']);
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Delete');
			await press(fixture, 'x');
			expect(field().value).toBe('Delx');
			expect(activeItem()).toBeNull();
			expect(get('empty').textContent).toBe('No actions found.');
			expect(focused()).toBe('input');
		});

		it('does not focus the input when an item is tapped after a touch open [menu-156]', async () => {
			await renderClosed();
			const tap = (type: string, target: Element) =>
				target.dispatchEvent(
					new PointerEvent(type, { bubbles: true, pointerType: 'touch', width: 20, height: 20, pressure: 0.5 }),
				);
			tap('pointerdown', get('trigger'));
			tap('pointerup', get('trigger'));
			get('trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
			await until(fixture, () => expect(find('input')).not.toBeNull());
			await settle(fixture);
			expect(focused()).toBe('popup');

			tap('pointerdown', get('item-1'));
			tap('pointerup', get('item-1'));
			get('item-1').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
			get('item-1').dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
			await settle(fixture);
			expect(focused()).not.toBe('input');
			expect(fixture.componentInstance.inputFocused).not.toHaveBeenCalled();
		});

		it('does not focus the input when opened on hover [menu-157]', async () => {
			await renderClosed((host) => host.openOnHover.set(true));
			await userEvent.hover(get('trigger'));
			await until(fixture, () => expect(find('input')).not.toBeNull());
			await settle(fixture);
			expect(focused()).not.toBe('input');
			expect(fixture.componentInstance.inputFocused).not.toHaveBeenCalled();
		});

		it('highlights the first action again when reopening [menu-158]', async () => {
			await renderClosed();
			await openWithKey('{Enter}');
			await press(fixture, '{ArrowDown}{Escape}');
			await until(fixture, () => expect(focused()).toBe('trigger'));
			await openWithKey('{Enter}');
			expect(activeItem()).toBe('Rename');
		});

		it('filters items and runs the highlighted one while focus stays on the input [menu-253]', async () => {
			await renderClosed((host) => host.items.set(['Apple', 'Banana']));
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(focused()).toBe('input'));
			expect(get('trigger').getAttribute('aria-haspopup')).toBe('dialog');
			expect(get('popup').getAttribute('role')).toBe('dialog');
			expect(get('popup').contains(get('list'))).toBe(true);
			expect(activeItem()).toBeNull();
			expect([get('item-0'), get('item-1')].map((item) => item.getAttribute('tabindex'))).toEqual(['-1', '-1']);
			await press(fixture, 'ban{ArrowDown}');
			expect(shownItems()).toEqual(['Banana']);
			expect(focused()).toBe('input');
			expect(activeItem()).toBe('Banana');
			expect(get('item-1').getAttribute('tabindex')).toBe('-1');
			expect(get('popup').hasAttribute('aria-activedescendant')).toBe(false);
			await press(fixture, '{Enter}');
			expect(fixture.componentInstance.chosen).toHaveBeenCalledExactlyOnceWith('Banana');
		});

		it('shows the focus ring of the input when a pointer opens the menu [menu-197]', async () => {
			await renderClosed();
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(focused()).toBe('input'));
			await settle(fixture);
			expect(field().hasAttribute('data-highlighted')).toBe(true);
		});
	});

	describe('real focus on an item or the list', () => {
		it('replays keys from an item that holds real focus and activates on Enter [menu-410]', async () => {
			fixture = await renderFilterMenu((host) => host.items.set(['Rename', 'Delete']));
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Rename');
			get('item-0').focus();
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Delete');
			expect(focused()).toBe('input');
			get('item-1').focus();
			await press(fixture, '{Enter}');
			expect(fixture.componentInstance.chosen).toHaveBeenCalledExactlyOnceWith('Delete');
		});

		it('clears the highlight when focus returns to the input from an item [menu-411]', async () => {
			fixture = await renderFilterMenu();
			await press(fixture, '{ArrowDown}');
			get('item-0').focus();
			field().focus();
			await settle(fixture);
			expect(activeItem()).toBeNull();
		});

		it('keeps the highlight when focus returns to the input with autoHighlight="always" [menu-412]', async () => {
			fixture = await renderFilterMenu((host) => host.autoHighlight.set('always'));
			expect(activeItem()).toBe('Rename');
			get('item-0').focus();
			field().focus();
			await settle(fixture);
			expect(activeItem()).toBe('Rename');
		});

		it('keeps virtual focus on the input without making the list tabbable [menu-413]', async () => {
			fixture = await renderFilterMenu();
			expect(get('list').tabIndex).toBe(-1);
			await press(fixture, '{ArrowDown}');
			expect(get('item-0').getAttribute('tabindex')).toBe('-1');
			expect(activeItem()).toBe('Rename');
			expect(focused()).toBe('input');
		});

		function focusList(): void {
			field().blur();
			get('list').focus();
			expect(focused()).toBe('list');
		}

		const keyOnList = (key: string) =>
			get('list').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

		it('replays navigation keys on the input instead of scrolling [menu-414]', async () => {
			fixture = await renderFilterMenu();
			focusList();
			expect(keyOnList('ArrowDown')).toBe(false);
			await settle(fixture);
			expect(activeItem()).toBe('Rename');
			expect(focused()).toBe('input');
		});

		it('commits the highlighted item when Enter lands on the list [menu-415]', async () => {
			fixture = await renderFilterMenu();
			await press(fixture, '{ArrowDown}');
			focusList();
			keyOnList('Enter');
			expect(fixture.componentInstance.chosen).toHaveBeenCalledExactlyOnceWith('Rename');
		});

		it('still closes the menu with Escape [menu-416]', async () => {
			fixture = await renderFilterMenu();
			focusList();
			await userEvent.keyboard('{Escape}');
			await until(fixture, () => expect(find('popup')).toBeNull());
		});

		it('hands typing keys back to the input [menu-417]', async () => {
			fixture = await renderFilterMenu();
			focusList();
			await press(fixture, 'd');
			expect(focused()).toBe('input');
			expect(field().value).toBe('d');
			expect(shownItems()).toEqual(['Duplicate', 'Delete']);
		});
	});

	describe('horizontal', () => {
		const horizontal = (host: FilterMenuHost) => {
			host.orientation.set('horizontal');
			host.items.set(['Alpha', 'Apple', 'Beta']);
		};

		it('exposes horizontal navigation on the menu instead of the dialog [menu-419]', async () => {
			fixture = await renderFilterMenu((host) => {
				horizontal(host);
				host.autoHighlight.set('always');
			});
			expect(get('list').getAttribute('aria-orientation')).toBe('horizontal');
			expect(get('popup').hasAttribute('aria-orientation')).toBe(false);
			await press(fixture, '{ArrowRight}');
			expect(activeItem()).toBe('Apple');
		});

		it('enters the results with the vertical arrows after typing [menu-420]', async () => {
			fixture = await renderFilterMenu(horizontal);
			await press(fixture, 'p');
			expect(shownItems()).toEqual(['Alpha', 'Apple']);
			await press(fixture, '{ArrowLeft}');
			expect(activeItem()).toBeNull();
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Alpha');
			await press(fixture, '{ArrowRight}');
			expect(activeItem()).toBe('Apple');
			await press(fixture, '{ArrowLeft}');
			expect(activeItem()).toBe('Alpha');
		});

		it('enters the results from the end with ArrowUp [menu-421]', async () => {
			fixture = await renderFilterMenu(horizontal);
			await press(fixture, '{ArrowUp}');
			expect(activeItem()).toBe('Beta');
		});

		it('highlights the first item when opened from the trigger with ArrowDown [menu-422]', async () => {
			await renderClosed((host) => {
				horizontal(host);
				host.disabledItems.set([]);
			});
			await openWithKey('{ArrowDown}');
			expect(activeItem()).toBe('Alpha');
		});
	});

	describe('itemHighlighted', () => {
		const reported = () =>
			fixture.componentInstance.highlighted.mock.calls.map(([details]) => [
				details.item?.textContent.trim() ?? null,
				details.label?.trim() ?? null,
				details.reason,
			]);

		it('reports keyboard highlights while the input keeps focus [menu-180]', async () => {
			fixture = await renderFilterMenu((host) => host.labels.set({ Duplicate: 'Copy' }));
			await press(fixture, '{ArrowDown}{ArrowDown}');
			expect(reported()).toEqual([
				['Rename', 'Rename', 'keyboard'],
				['Duplicate', 'Copy', 'keyboard'],
			]);
			expect(fixture.componentInstance.highlighted.mock.lastCall?.[0].event).toBeInstanceOf(KeyboardEvent);
		});

		for (const orientation of ['vertical', 'horizontal'] as const) {
			it(`passes the keydown to itemHighlighted in a ${orientation} menu [menu-334]`, async () => {
				fixture = await renderFilterMenu((host) => host.orientation.set(orientation));
				await press(fixture, '{ArrowDown}');
				expect(reported()).toEqual([['Rename', 'Rename', 'keyboard']]);
				const event = fixture.componentInstance.highlighted.mock.lastCall?.[0].event;
				expect(event).toBeInstanceOf(KeyboardEvent);
				expect(event).toHaveProperty('key', 'ArrowDown');
			});
		}

		it('reports the auto-highlighted item as a programmatic change [menu-181]', async () => {
			fixture = await renderFilterMenu((host) => host.autoHighlight.set(true));
			await press(fixture, 'dup');
			expect(reported().at(-1)).toEqual(['Duplicate', 'Duplicate', 'none']);
			await press(fixture, 'zzz');
			expect(reported().at(-1)).toEqual([null, null, 'none']);
		});

		it('does not report the item that takes the highlighted index when an item is inserted [menu-182]', async () => {
			fixture = await renderFilterMenu((host) => host.keyed.set(true));
			await press(fixture, '{ArrowDown}{ArrowDown}');
			fixture.componentInstance.highlighted.mockClear();
			fixture.componentInstance.items.set(['Archive', 'Rename', 'Duplicate', 'Delete']);
			await settle(fixture);
			expect(reported()).toEqual([[null, null, 'none']]);
			expect(activeItem()).toBeNull();
		});

		it('keeps the highlight when an item the query filters out is appended [menu-183]', async () => {
			fixture = await renderFilterMenu((host) => {
				host.keyed.set(true);
				host.items.set(['Report A', 'Report B', 'Other']);
			});
			await press(fixture, 'rep{ArrowDown}{ArrowDown}');
			expect(activeItem()).toBe('Report B');
			fixture.componentInstance.highlighted.mockClear();
			fixture.componentInstance.items.set(['Report A', 'Report B', 'Other', 'Zebra']);
			await settle(fixture);
			expect(shownItems()).toEqual(['Report A', 'Report B']);
			expect(activeItem()).toBe('Report B');
			expect(reported()).toEqual([]);
		});

		it('keeps the highlight when an item is appended after reopening from a filtered session [menu-184]', async () => {
			await renderClosed((host) => {
				host.keyed.set(true);
				host.items.set(['Save', 'Save as', 'Delete']);
			});
			await openWithKey('{Enter}');
			await press(fixture, 'sav{Escape}');
			await until(fixture, () => expect(focused()).toBe('trigger'));
			await openWithKey('{Enter}');
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Save as');
			fixture.componentInstance.items.set(['Save', 'Save as', 'Delete', 'Recent']);
			await settle(fixture);
			expect(shownItems()).toContain('Recent');
			expect(activeItem()).toBe('Save as');
		});
	});
});
