import type { ComponentFixture } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';
import { type FilterParentHost, pointedAt, renderFilterParent } from './brn-submenu-filter-testing.test';

describe('a submenu of a filterable menu that always highlights an item', () => {
	let fixture: ComponentFixture<FilterParentHost>;

	beforeEach(async () => {
		fixture = await renderFilterParent((host) => {
			host.parentAutoHighlight.set('always');
		});
		await until(fixture, () => expect(pointedAt('input')).toBe('folder-trigger'));
	});

	it('stays open when a key opened it, and nothing in the menu is highlighted meanwhile', async () => {
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('input')).toBe('share-trigger');
		await press(fixture, '{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('email'));
		await settle(fixture, 50);
		expect(find('share-popup')).not.toBeNull();
		expect(focused()).toBe('email');
		expect(pointedAt('input')).toBeNull();
	});

	it('stays open when the first item opened it', async () => {
		await press(fixture, '{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await settle(fixture, 50);
		expect(find('folder-popup')).not.toBeNull();
		expect(pointedAt('input')).toBeNull();
	});

	it('stays open when an item of the menu changes', async () => {
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('email'));
		fixture.componentInstance.renameText.set('Give another name');
		await settle(fixture, 50);
		expect(find('share-popup')).not.toBeNull();
		expect(focused()).toBe('email');
		expect(pointedAt('input')).toBeNull();
	});

	it('stays open while the mouse has the focus in it and an item of the menu goes away', async () => {
		await userEvent.hover(get('folder-trigger'));
		await until(fixture, () => expect(find('folder-popup')).not.toBeNull());
		await userEvent.hover(get('folder-input'));
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		expect(pointedAt('input')).toBe('folder-trigger');
		fixture.componentInstance.withRename.set(false);
		await settle(fixture, 50);
		expect(find('rename')).toBeNull();
		expect(find('folder-popup')).not.toBeNull();
		expect(focused()).toBe('folder-input');
	});

	it('does not stop the automatic highlight when the app keeps it closed', async () => {
		fixture.componentInstance.folderOpen.set(false);
		await settle(fixture);
		await press(fixture, '{ArrowRight}');
		expect(find('folder-popup')).toBeNull();
		expect(focused()).toBe('input');
		await press(fixture, 'ren');
		expect(pointedAt('input')).toBe('rename');
	});

	it('gives the automatic highlight back when it closes without the focus', async () => {
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('email'));
		get('extra').focus();
		await until(fixture, () => expect(find('share-popup')).toBeNull());
		expect(focused()).toBe('extra');
		fixture.componentInstance.renameText.set('Give another name');
		await until(fixture, () => expect(pointedAt('input')).toBe('folder-trigger'));
	});

	it('gives the highlight back to its trigger, and the next query highlights again', async () => {
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('email'));
		await press(fixture, '{ArrowLeft}');
		await until(fixture, () => expect(find('share-popup')).toBeNull());
		expect(focused()).toBe('input');
		expect(pointedAt('input')).toBe('share-trigger');
		await press(fixture, 'ren');
		expect(pointedAt('input')).toBe('rename');
		expect(get('share-trigger').hidden).toBe(true);
	});
});
