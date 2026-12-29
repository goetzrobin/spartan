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

describe('the highlight of a filterable menu', () => {
	let fixture: ComponentFixture<FilterMenuHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function clearField(): Promise<void> {
		await userEvent.clear(field());
		await settle(fixture);
	}

	describe('autoHighlight', () => {
		it('automatically highlights the first match after the user types [menu-199]', async () => {
			fixture = await renderFilterMenu((host) => host.autoHighlight.set(true));
			expect(activeItem()).toBeNull();
			await press(fixture, 'del');
			expect(activeItem()).toBe('Delete');
		});

		it('updates the active descendant when filtering replaces the item [menu-200]', async () => {
			fixture = await renderFilterMenu((host) => {
				host.autoHighlight.set('always');
				host.items.set(['Apple', 'Banana']);
				host.value.set('');
				host.ids.set({ Apple: 'apple-item', Banana: 'banana-item' });
			});
			expect(activeItem()).toBe('Apple');
			expect(field().getAttribute('aria-activedescendant')).toBe('apple-item');
			fixture.componentInstance.value.set('ban');
			await settle(fixture);
			expect(activeItem()).toBe('Banana');
			expect(field().getAttribute('aria-activedescendant')).toBe('banana-item');
			expect(shownItems()).toEqual(['Banana']);
		});

		it('always highlights the first item when autoHighlight is "always" [menu-201]', async () => {
			fixture = await renderFilterMenu((host) => host.autoHighlight.set('always'));
			expect(activeItem()).toBe('Rename');
			await press(fixture, 'd');
			expect(activeItem()).toBe('Duplicate');
		});

		it.each([true, 'always'] as const)(
			'keeps a highlight when typing does not change the trimmed query with autoHighlight=%s [menu-202]',
			async (autoHighlight) => {
				fixture = await renderFilterMenu((host) => {
					host.autoHighlight.set(autoHighlight);
					host.items.set(['Google Calendar', 'Google Chrome']);
				});
				await press(fixture, 'Google');
				expect(activeItem()).toBe('Google Calendar');
				await press(fixture, ' ');
				expect(activeItem()).toBe('Google Calendar');
			},
		);

		it.each([true, 'always'] as const)(
			'does not allow arrow navigation to escape when autoHighlight is %s [menu-203]',
			async (autoHighlight) => {
				fixture = await renderFilterMenu((host) => {
					host.autoHighlight.set(autoHighlight);
					host.items.set(['Rename', 'Delete']);
				});
				if (autoHighlight === true) await press(fixture, 'e');
				expect(activeItem()).toBe('Rename');
				await press(fixture, '{ArrowUp}');
				expect(activeItem()).toBe('Delete');
				await press(fixture, '{ArrowDown}');
				expect(activeItem()).toBe('Rename');
			},
		);

		it('clears the automatic highlight when a typed query is cleared [menu-205]', async () => {
			fixture = await renderFilterMenu((host) => host.autoHighlight.set(true));
			await press(fixture, 'del');
			expect(activeItem()).toBe('Delete');
			await clearField();
			expect(activeItem()).toBeNull();
		});

		it('clears a navigated highlight when Clear is pressed [menu-206]', async () => {
			fixture = await renderFilterMenu((host) => {
				host.autoHighlight.set(true);
				host.items.set(['Rename', 'Delete']);
			});
			await press(fixture, 'e{ArrowDown}');
			expect(activeItem()).toBe('Delete');
			await userEvent.click(get('clear'));
			await settle(fixture);
			expect(activeItem()).toBeNull();
		});

		it('restores the first item when an always-highlighted query is cleared [menu-207]', async () => {
			fixture = await renderFilterMenu((host) => host.autoHighlight.set('always'));
			await press(fixture, 'del');
			expect(activeItem()).toBe('Delete');
			await clearField();
			expect(activeItem()).toBe('Rename');
		});

		it('clears the highlight when no items match [menu-208]', async () => {
			fixture = await renderFilterMenu((host) => host.autoHighlight.set(true));
			await press(fixture, 'missing');
			expect(activeItem()).toBeNull();
			expect(shownItems()).toEqual([]);
		});

		it('continues keyboard navigation from the automatic highlight and activates it [menu-209]', async () => {
			fixture = await renderFilterMenu((host) => host.autoHighlight.set(true));
			await press(fixture, 'd');
			expect(activeItem()).toBe('Duplicate');
			await press(fixture, '{ArrowDown}{Enter}');
			expect(fixture.componentInstance.chosen).toHaveBeenCalledExactlyOnceWith('Delete');
		});

		it('preserves a pointer highlight when autoHighlight is "always" [menu-211]', async () => {
			fixture = await renderFilterMenu((host) => host.autoHighlight.set('always'));
			await userEvent.hover(get('item-2'));
			await settle(fixture);
			expect(activeItem()).toBe('Delete');
			await userEvent.unhover(get('item-2'));
			await settle(fixture);
			expect(activeItem()).toBe('Delete');
		});

		it('clears a pointer highlight on pointer leave by default [menu-333]', async () => {
			fixture = await renderFilterMenu();
			await userEvent.hover(get('item-2'));
			await settle(fixture);
			expect(activeItem()).toBe('Delete');
			await userEvent.unhover(get('item-2'));
			await settle(fixture);
			expect(activeItem()).toBeNull();
			expect(focused()).toBe('input');
		});

		it('keeps the highlight when an item\'s text changes with autoHighlight="always" [menu-212]', async () => {
			fixture = await renderFilterMenu((host) => {
				host.autoHighlight.set('always');
				host.items.set(['Inbox (1)', 'Archive', 'Delete']);
			});
			await press(fixture, '{ArrowDown}{ArrowDown}');
			expect(activeItem()).toBe('Delete');
			fixture.componentInstance.items.set(['Inbox (2)', 'Archive', 'Delete']);
			await settle(fixture);
			expect(shownItems()).toEqual(['Inbox (2)', 'Archive', 'Delete']);
			expect(activeItem()).toBe('Delete');
		});
	});

	describe('keys', () => {
		async function openWithKeyboard(): Promise<void> {
			get('trigger').focus();
			await userEvent.keyboard('{Enter}');
			await until(fixture, () => expect(focused()).toBe('input'));
			await settle(fixture);
		}

		it('keeps Home and End as caret keys until an item is highlighted [menu-218]', async () => {
			fixture = await renderFilterMenu((host) => host.defaultValue.set('rename'));
			field().setSelectionRange(3, 3);
			await press(fixture, '{Home}');
			expect(field().selectionStart).toBe(0);
			expect(activeItem()).toBeNull();
			await press(fixture, '{End}');
			expect(field().selectionStart).toBe('rename'.length);
			expect(activeItem()).toBeNull();
		});

		it('keeps Home and End as caret keys while the input is empty [menu-219]', async () => {
			fixture = await renderFilterMenu();
			await press(fixture, '{End}');
			expect(activeItem()).toBeNull();
			await press(fixture, '{Home}');
			expect(activeItem()).toBeNull();
		});

		it('keeps the caret keys while a query is highlighted automatically [menu-220]', async () => {
			fixture = await renderFilterMenu((host) => {
				host.autoHighlight.set(true);
				host.items.set(['Rename', 'Remove']);
			});
			await press(fixture, 'rem');
			expect(activeItem()).toBe('Remove');
			await press(fixture, '{ArrowLeft}');
			expect(field().selectionStart).toBe(2);
			await press(fixture, '{Home}');
			expect(field().selectionStart).toBe(0);
			await press(fixture, '{ArrowRight}');
			expect(field().selectionStart).toBe(1);
			expect(activeItem()).toBe('Remove');
		});

		it('keeps the caret keys after navigating to an item while the query is not empty [menu-221]', async () => {
			fixture = await renderFilterMenu((host) => host.items.set(['Rename', 'Remove']));
			await press(fixture, 're{ArrowDown}');
			expect(activeItem()).toBe('Rename');
			await press(fixture, '{ArrowLeft}');
			expect(field().selectionStart).toBe(1);
			await press(fixture, '{End}');
			expect(field().selectionStart).toBe(2);
			expect(activeItem()).toBe('Rename');
		});

		it('uses Home and End for list navigation after an item is highlighted [menu-224]', async () => {
			fixture = await renderFilterMenu();
			await press(fixture, '{ArrowDown}{ArrowDown}');
			await press(fixture, '{Home}');
			expect(activeItem()).toBe('Rename');
			await press(fixture, '{End}');
			expect(activeItem()).toBe('Delete');
		});

		it('walks the list with the arrow keys and releases the highlight at the end [menu-269]', async () => {
			fixture = await renderFilterMenu((host) => host.defaultOpen.set(false));
			await openWithKeyboard();
			expect(activeItem()).toBe('Rename');
			await press(fixture, '{ArrowDown}{ArrowDown}');
			expect(activeItem()).toBe('Delete');
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBeNull();
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Rename');
		});

		it('starts navigation from the top again after closing and reopening [menu-270]', async () => {
			fixture = await renderFilterMenu((host) => host.defaultOpen.set(false));
			await openWithKeyboard();
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Duplicate');
			await press(fixture, '{Escape}');
			await until(fixture, () => expect(find('list')).toBeNull());
			await openWithKeyboard();
			expect(activeItem()).toBe('Rename');
		});

		it('keeps the highlight in step with the item after the input is refocused [menu-271]', async () => {
			fixture = await renderFilterMenu((host) => host.defaultOpen.set(false));
			await openWithKeyboard();
			await press(fixture, '{ArrowDown}');
			field().blur();
			field().focus();
			await settle(fixture);
			expect(activeItem()).toBe('Duplicate');
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Delete');
		});

		it('resets the highlight when the query changes and rebuilds it from the first match [menu-272]', async () => {
			fixture = await renderFilterMenu((host) => host.defaultOpen.set(false));
			await openWithKeyboard();
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Duplicate');
			await press(fixture, 'e');
			expect(activeItem()).toBeNull();
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Rename');
		});

		it('does not move the highlight while typing into the input [menu-273]', async () => {
			fixture = await renderFilterMenu();
			await press(fixture, 'd');
			expect(shownItems()).toEqual(['Duplicate', 'Delete']);
			expect(activeItem()).toBeNull();
		});
	});
});
