import type { ComponentFixture } from '@angular/core/testing';
import {
	type FilterMenuHost,
	activeItem,
	field,
	press,
	renderFilterMenu,
	shownItems,
} from './brn-menu-filter-testing.test';
import { get, settle, until } from './brn-menu-testing.test';

describe('the items of an open filterable menu that change', () => {
	let fixture: ComponentFixture<FilterMenuHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('points at an item by the id it has when a key gets there [menu-418]', async () => {
		fixture = await renderFilterMenu((host) => {
			host.ids.set({ Duplicate: 'old-id' });
		});
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Rename');
		fixture.componentInstance.ids.set({ Duplicate: 'new-id' });
		await settle(fixture);
		await press(fixture, '{ArrowDown}');
		expect(field().getAttribute('aria-activedescendant')).toBe('new-id');
	});

	it('filters open items again for each locale the app sets', async () => {
		fixture = await renderFilterMenu((host) => {
			host.items.set(['Räume', 'Delete']);
			host.locale.set('en');
		});
		await press(fixture, 'raum');
		expect(shownItems()).toEqual(['Räume']);
		fixture.componentInstance.locale.set('sv');
		await until(fixture, () => expect(shownItems()).toEqual([]));
		fixture.componentInstance.locale.set('en');
		await until(fixture, () => expect(shownItems()).toEqual(['Räume']));
	});

	it('leaves an empty menu once the last item goes away [menu-787]', async () => {
		fixture = await renderFilterMenu();
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Rename');
		expect(get('empty').textContent.trim()).toBe('');
		fixture.componentInstance.items.set([]);
		await until(fixture, () => expect(get('empty').textContent.trim()).toBe('No actions found.'));
		expect(field().hasAttribute('aria-activedescendant')).toBe(false);
		await press(fixture, '{ArrowDown}');
		expect(field().hasAttribute('aria-activedescendant')).toBe(false);
	});
});
