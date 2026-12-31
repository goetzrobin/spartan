import { press } from './brn-menu-filter-testing.test';
import { focused, get, until } from './brn-menu-testing.test';
import { pointedAt, renderFilterParent } from './brn-submenu-filter-testing.test';

function keysOn(id: string): string[] {
	const keys: string[] = [];
	get(id).addEventListener('keydown', (event) => keys.push(event.key));
	return keys;
}

describe('a key pressed in the input of a filterable menu', () => {
	it('opens the highlighted submenu without a keydown on its trigger [menu-247]', async () => {
		const fixture = await renderFilterParent();
		const keys = keysOn('folder-trigger');
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('input')).toBe('folder-trigger');
		await press(fixture, '{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		expect(keys).toEqual([]);
	});

	it('closes the submenu it is in without a keydown on the highlighted trigger [menu-247]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('folder-input')).toBe('more-trigger');
		const keys = keysOn('more-trigger');
		await press(fixture, '{ArrowLeft}');
		await until(fixture, () => expect(focused()).toBe('input'));
		expect(pointedAt('input')).toBe('folder-trigger');
		expect(keys).toEqual([]);
	});
});
