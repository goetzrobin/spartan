import { userEvent } from 'vitest/browser';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, until } from './brn-menu-testing.test';
import { renderFilterParent } from './brn-submenu-filter-testing.test';

describe('the trigger of a submenu in a filterable menu', () => {
	it('is not kept once the menu closes with its submenu open and opens again [menu-370]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await userEvent.click(document.body);
		await until(fixture, () => expect(find('popup')).toBeNull());
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(focused()).toBe('input'));
		await press(fixture, 'zzz');
		expect(get('folder-trigger').hidden).toBe(true);
	});
});
