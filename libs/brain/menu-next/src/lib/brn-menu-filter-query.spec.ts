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
import { get, settle } from './brn-menu-testing.test';

describe('the query of a filterable menu', () => {
	let fixture: ComponentFixture<FilterMenuHost>;

	afterEach(() => {
		fixture.destroy();
	});

	function compose(type: 'input' | 'compositionstart' | 'compositionend', value: string): void {
		field().value = value;
		field().dispatchEvent(
			type === 'input'
				? new InputEvent('input', { bubbles: true, isComposing: true })
				: new CompositionEvent(type, { bubbles: true }),
		);
	}

	it('does not activate the highlighted item when Enter commits an IME composition [menu-254]', async () => {
		fixture = await renderFilterMenu();
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Rename');

		field().dispatchEvent(
			new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter', keyCode: 229 }),
		);
		await settle(fixture);

		expect(fixture.componentInstance.chosen).not.toHaveBeenCalled();
	});

	it('disables filter controls when the root is disabled [menu-256]', async () => {
		fixture = await renderFilterMenu((host) => {
			host.disabled.set(true);
			host.open.set(true);
			host.defaultValue.set('a');
		});
		expect(field().disabled).toBe(true);
		expect(get('clear').hasAttribute('disabled')).toBe(true);
	});

	it('uses an updated custom filter function [menu-257]', async () => {
		fixture = await renderFilterMenu((host) => {
			host.items.set(['Apple', 'Banana']);
			host.defaultValue.set('a');
			host.filter.set((item, query) => item.toLowerCase().startsWith(query));
		});
		expect(shownItems()).toEqual(['Apple']);
		fixture.componentInstance.filter.set((item, query) => item.toLowerCase().endsWith(query));
		await settle(fixture);
		expect(shownItems()).toEqual(['Banana']);
	});

	it('uses the configured locale for default matching [menu-217]', async () => {
		fixture = await renderFilterMenu((host) => {
			host.items.set(['Istanbul']);
			host.locale.set('tr');
			host.defaultValue.set('ı');
		});
		expect(shownItems()).toEqual(['Istanbul']);
		fixture.componentInstance.locale.set('en');
		await settle(fixture);
		expect(shownItems()).toEqual([]);
	});

	it('keeps every item visible when filtering is turned off with null [menu-297]', async () => {
		fixture = await renderFilterMenu((host) => host.filter.set(null));
		await press(fixture, 'zzz');
		expect(shownItems()).toEqual(['Rename', 'Duplicate', 'Delete']);
	});

	it('filters on the committed text, not the composition in progress [menu-307]', async () => {
		fixture = await renderFilterMenu((host) => host.items.set(['日本語', 'Rename']));
		const { changed } = fixture.componentInstance;
		compose('compositionstart', '');
		compose('input', 'にほ');
		await settle(fixture);
		expect(field().value).toBe('にほ');
		expect(changed).not.toHaveBeenCalled();
		expect(shownItems()).toEqual(['日本語', 'Rename']);
		expect(get('empty').textContent).toBe('');

		compose('input', '日本');
		compose('compositionend', '日本');
		await settle(fixture);

		expect(changed).toHaveBeenCalledExactlyOnceWith('日本', 'input-change');
		expect(shownItems()).toEqual(['日本語']);
	});

	describe('a composition in progress', () => {
		async function startComposing(setUp: (host: FilterMenuHost) => void = () => undefined): Promise<void> {
			fixture = await renderFilterMenu(setUp);
			compose('compositionstart', '');
			compose('input', 'にほ');
			await settle(fixture);
			expect(field().value).toBe('にほ');
		}

		it('is not overwritten when items arrive', async () => {
			await startComposing();
			fixture.componentInstance.items.update((items) => [...items, '日本語']);
			await settle(fixture);
			expect(field().value).toBe('にほ');
		});

		it('is not overwritten when the app changes the query it controls, which counts once it ends', async () => {
			await startComposing((host) => host.value.set(''));
			fixture.componentInstance.value.set('ren');
			await settle(fixture);
			expect(field().value).toBe('にほ');
			compose('compositionend', 'にほ');
			await settle(fixture);
			expect(fixture.componentInstance.changed).toHaveBeenCalledExactlyOnceWith('にほ', 'input-change');
			expect(field().value).toBe('ren');
		});

		it('filters at each edit on Android, where some keyboards make all typing one composition', async () => {
			vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 15; Pixel 9)');
			fixture = await renderFilterMenu();
			vi.restoreAllMocks();
			compose('compositionstart', '');
			compose('input', 'del');
			await settle(fixture);
			expect(shownItems()).toEqual(['Delete']);
			compose('compositionend', 'del');
			await settle(fixture);
			expect(fixture.componentInstance.changed).toHaveBeenCalledExactlyOnceWith('del', 'input-change');
		});
	});

	it('reports input-change while typing [menu-308]', async () => {
		fixture = await renderFilterMenu();
		await press(fixture, 'r');
		expect(fixture.componentInstance.changed).toHaveBeenCalledExactlyOnceWith('r', 'input-change');
	});

	it('reports input-clear when the field is emptied [menu-309]', async () => {
		fixture = await renderFilterMenu();
		await press(fixture, 'r');
		await userEvent.clear(field());
		expect(fixture.componentInstance.changed).toHaveBeenLastCalledWith('', 'input-clear');
	});

	it('reports clear-press when the clear button is used [menu-310]', async () => {
		fixture = await renderFilterMenu();
		await press(fixture, 'r');
		await userEvent.click(get('clear'));
		expect(fixture.componentInstance.changed).toHaveBeenLastCalledWith('', 'clear-press');
	});

	it('reports popup-close when a controlled close discards the query [menu-311]', async () => {
		fixture = await renderFilterMenu((host) => {
			host.open.set(true);
			host.defaultValue.set('ren');
		});
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		await settle(fixture);
		expect(fixture.componentInstance.changed).toHaveBeenCalledExactlyOnceWith('', 'popup-close');
	});
});
