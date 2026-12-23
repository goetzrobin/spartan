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
import { find, focused, get, hover, until } from './brn-menu-testing.test';

describe('a key on the trigger of an open filterable menu', () => {
	let fixture: ComponentFixture<FilterMenuHost>;

	afterEach(() => {
		fixture.destroy();
	});

	describe('that hover opened', () => {
		beforeEach(async () => {
			fixture = await renderFilterMenu((host) => {
				host.defaultOpen.set(false);
				host.openOnHover.set(true);
			});
			get('trigger').focus();
			hover(get('trigger'));
			await until(fixture, () => expect(find('input')).not.toBeNull());
			expect(focused()).toBe('trigger');
		});

		it('moves the focus into the input and highlights the first item with ArrowDown [menu-174]', async () => {
			await press(fixture, '{ArrowDown}');
			expect(focused()).toBe('input');
			expect(activeItem()).toBe('Rename');
		});

		it('moves a typed character into the input [menu-175]', async () => {
			await press(fixture, 'r');
			expect(focused()).toBe('input');
			expect(field().value).toBe('r');
		});

		it('stays on the trigger with a modifier, or when it points across the list [menu-176]', async () => {
			await press(fixture, '{Control>}r{/Control}');
			expect(focused()).toBe('trigger');
			await press(fixture, '{ArrowRight}');
			expect(focused()).toBe('trigger');
			expect(activeItem()).toBeNull();
		});

		it('stays on the trigger when the app prevents it [menu-177]', async () => {
			const prevent = (event: Event) => {
				event.preventDefault();
			};
			get('trigger').addEventListener('keydown', prevent, { capture: true });
			await press(fixture, '{ArrowDown}');
			expect(focused()).toBe('trigger');
			expect(activeItem()).toBeNull();
		});
	});

	describe('that a press opened, once the focus is back on it', () => {
		beforeEach(async () => {
			fixture = await renderFilterMenu((host) => {
				host.defaultOpen.set(false);
			});
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(focused()).toBe('input'));
			get('trigger').focus();
			expect(activeItem()).toBeNull();
		});

		it('highlights one item with one arrow key [menu-697]', async () => {
			await press(fixture, '{ArrowDown}');
			expect(focused()).toBe('input');
			expect(activeItem()).toBe('Rename');
		});

		it('filters the items with what is typed [menu-698]', async () => {
			await press(fixture, 'd');
			expect(focused()).toBe('input');
			expect(field().value).toBe('d');
			expect(shownItems()).toEqual(['Duplicate', 'Delete']);
		});

		it('still closes the menu with Enter', async () => {
			await press(fixture, '{Enter}');
			await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
		});
	});
});
