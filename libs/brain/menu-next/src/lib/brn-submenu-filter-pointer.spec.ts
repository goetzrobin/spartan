import type { ComponentFixture } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';
import { pointedAt, renderFilterParent, renderPlainParent } from './brn-submenu-filter-testing.test';

async function hoverOver(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	await userEvent.hover(get(id));
	await settle(fixture);
}

async function openByHover(fixture: ComponentFixture<unknown>, name: string): Promise<void> {
	await hoverOver(fixture, `${name}-trigger`);
	await until(fixture, () => expect(find(`${name}-popup`)).not.toBeNull());
	await settle(fixture);
}

describe('the pointer in a filterable menu with submenus', () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it('opens a submenu, keeps its trigger highlighted and leaves the focus in the input [menu-263]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		expect(focused()).toBe('input');
		expect(pointedAt('input')).toBe('folder-trigger');
	});

	it('moves the focus into the input of the submenu once it enters that input [menu-250]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		expect(focused()).toBe('input');
		await hoverOver(fixture, 'folder-input');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		expect(get('folder-input').hasAttribute('data-highlighted')).toBe(true);
		expect(pointedAt('folder-input')).toBeNull();
		expect(pointedAt('input')).toBe('folder-trigger');
	});

	it('leaves a submenu it opened to the close key [menu-251]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'folder-input');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, '{ArrowLeft}');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		expect(focused()).toBe('input');
		expect(pointedAt('input')).toBe('folder-trigger');
	});

	it('leaves a plain submenu it opened to the open key, which focuses the first item [menu-252]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'share');
		expect(focused()).toBe('input');
		await press(fixture, '{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('email'));
	});

	it('closes the submenu when it moves to another item [menu-293]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'rename');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		expect(pointedAt('input')).toBe('rename');
	});

	it('closes the submenu when it leaves its popup for another item [menu-294]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'documents');
		await hoverOver(fixture, 'rename');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
	});

	it('empties the query of a submenu it left [menu-295]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'folder-input');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, 'doc');
		await hoverOver(fixture, 'rename');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		await openByHover(fixture, 'folder');
		expect((get('folder-input') as HTMLInputElement).value).toBe('');
	});

	it('gives the focus back as soon as it closes a plain submenu, before its exit ends [menu-173]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.exiting.set('exiting');
		});
		await openByHover(fixture, 'share');
		await hoverOver(fixture, 'email');
		await until(fixture, () => expect(focused()).toBe('email'));
		await hoverOver(fixture, 'rename');
		await until(fixture, () => {
			expect(get('share-popup').hasAttribute('data-ending-style')).toBe(true);
			expect(focused()).toBe('input');
		});
	});

	it('closes a submenu it opened when a key moves the highlight on', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('input')).toBe('share-trigger');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
	});
});

describe('the pointer in a plain menu with a filterable submenu', () => {
	it('leaves the focus in the submenu input when it crosses the trigger again [menu-378]', async () => {
		const fixture = await renderPlainParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'folder-input');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, 'do');
		await hoverOver(fixture, 'folder-trigger');
		await settle(fixture, 50);
		expect(focused()).toBe('folder-input');
		await press(fixture, 'c');
		expect((get('folder-input') as HTMLInputElement).value).toBe('doc');
		expect(get('documents').hidden).toBe(false);
	});
});

describe('the query of a menu with submenus', () => {
	it('filters the triggers of its submenus like items [menu-258, menu-259, menu-261, menu-166]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, 'rename');
		expect(get('rename').hidden).toBe(false);
		expect(get('folder-trigger').hidden).toBe(true);
		expect(get('share-trigger').hidden).toBe(true);
		await userEvent.clear(get('input'));
		await press(fixture, 'move');
		expect(get('rename').hidden).toBe(true);
		expect(get('folder-trigger').hidden).toBe(false);
		await userEvent.clear(get('input'));
		await press(fixture, 'share');
		expect(get('share-trigger').hidden).toBe(false);
	});

	it('leaves the triggers out of the tab order [menu-262]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}');
		expect(get('folder-trigger').getAttribute('tabindex')).toBe('-1');
		expect(get('folder-trigger').getAttribute('aria-expanded')).toBe('false');
		expect(get('rename').hasAttribute('aria-expanded')).toBe(false);
		expect(focused()).toBe('input');
	});

	it('closes a submenu when it filters its trigger out [menu-264]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		expect(focused()).toBe('input');
		await press(fixture, 'rename');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		expect(get('folder-trigger').hidden).toBe(true);
		expect(get('rename').hidden).toBe(false);
	});

	it('is kept apart from the query of a submenu [menu-167]', async () => {
		const fixture = await renderFilterParent();
		expect(get('folder-trigger').getAttribute('aria-haspopup')).toBe('dialog');
		expect(get('share-trigger').getAttribute('aria-haspopup')).toBe('menu');
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, 'more');
		expect(get('documents').hidden).toBe(true);
		expect(get('more-trigger').hidden).toBe(false);
		expect(get('rename').hidden).toBe(false);
	});
});
