import type { ComponentFixture } from '@angular/core/testing';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, until } from './brn-menu-testing.test';
import { pointedAt, renderFilterParent, renderPlainParent } from './brn-submenu-filter-testing.test';

async function focusOn(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	await until(fixture, () => expect(focused()).toBe(id));
}

describe('a filterable submenu of a filterable menu', () => {
	it('opens with the open key and hands the focus to its input [menu-242]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('input')).toBe('folder-trigger');
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		expect(get('folder-input').hasAttribute('data-highlighted')).toBe(false);
		expect(pointedAt('folder-input')).toBe('documents');
		expect(pointedAt('input')).toBeNull();

		await press(fixture, '{ArrowLeft}');
		await focusOn(fixture, 'input');
		expect(pointedAt('input')).toBe('folder-trigger');
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('input')).toBe('share-trigger');
	});

	it('opens with Enter from the input [menu-248]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}{Enter}');
		await focusOn(fixture, 'folder-input');
		expect(pointedAt('input')).toBeNull();
		await press(fixture, '{ArrowLeft}');
		await focusOn(fixture, 'input');
		expect(pointedAt('input')).toBe('folder-trigger');
	});

	it.each([false, true])(
		'keeps the close key for the caret while its query is not empty (autoHighlight: %s) [menu-243]',
		async (autoHighlight) => {
			const fixture = await renderFilterParent((host) => {
				host.autoHighlight.set(autoHighlight);
			});
			await press(fixture, '{ArrowDown}{ArrowRight}');
			await focusOn(fixture, 'folder-input');
			await press(fixture, 'doc{ArrowLeft}');
			const input = get('folder-input') as HTMLInputElement;
			expect(focused()).toBe('folder-input');
			expect(input.selectionStart).toBe(2);
			expect(input.value).toBe('doc');
		},
	);

	it('opens and closes with the opposite keys from right to left [menu-244]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.dir.set('rtl');
		});
		await press(fixture, '{ArrowDown}{ArrowLeft}');
		await focusOn(fixture, 'folder-input');
		await press(fixture, '{ArrowRight}');
		await until(fixture, () => expect(find('folder-input')).toBeNull());
		await focusOn(fixture, 'input');
		expect(pointedAt('input')).toBe('folder-trigger');
	});

	it('gives the focus back on Escape, and the input filters again [menu-245]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		await press(fixture, '{Escape}');
		await focusOn(fixture, 'input');
		expect(pointedAt('input')).toBe('folder-trigger');
		await press(fixture, 'ren');
		expect(get('rename').hidden).toBe(false);
		expect(get('folder-trigger').hidden).toBe(true);
	});

	it('leaves the focus outside when the app closes it after the focus went there [menu-246]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.controlled.set(true);
			host.folderOpen.set(false);
		});
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		get('outside').focus();
		fixture.componentInstance.folderOpen.set(false);
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		expect(focused()).toBe('outside');
	});

	it('opens a submenu of its own from its input [menu-247]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('folder-input')).toBe('more-trigger');
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'archive');
		await press(fixture, '{ArrowLeft}');
		await focusOn(fixture, 'folder-input');
		await until(fixture, () => expect(pointedAt('folder-input')).toBe('more-trigger'));
		await press(fixture, '{ArrowLeft}');
		await focusOn(fixture, 'input');
		await until(fixture, () => expect(pointedAt('input')).toBe('folder-trigger'));
	});

	it('opens only the submenu of the highlighted item [menu-249]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		await press(fixture, '{Escape}');
		await focusOn(fixture, 'input');
		await press(fixture, '{ArrowUp}{ArrowUp}');
		expect(pointedAt('input')).toBe('rename');
		await press(fixture, '{ArrowRight}');
		expect(find('folder-popup')).toBeNull();
		expect(find('share-popup')).toBeNull();
		await press(fixture, '{ArrowUp}{ArrowRight}');
		await focusOn(fixture, 'email');
		expect(find('folder-popup')).toBeNull();
	});
});

describe('a plain submenu of a filterable menu', () => {
	it('is entered and left with the arrow keys from the input [menu-170]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}{ArrowDown}');
		expect(pointedAt('input')).toBe('share-trigger');
		await press(fixture, '{ArrowRight}');
		await focusOn(fixture, 'email');
		expect(get('share-trigger').hasAttribute('data-highlighted')).toBe(false);
		await press(fixture, '{ArrowDown}');
		expect(focused()).toBe('copy');
		await press(fixture, '{ArrowLeft}');
		await until(fixture, () => expect(find('share-popup')).toBeNull());
		expect(focused()).toBe('input');
		expect(pointedAt('input')).toBe('share-trigger');
	});

	it.each(['ArrowLeft', 'Escape'])(
		'gives the highlight back as soon as %s closes it, before its exit ends [menu-171]',
		async (key) => {
			const fixture = await renderFilterParent((host) => {
				host.exiting.set('exiting');
			});
			await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
			await focusOn(fixture, 'email');
			await press(fixture, `{${key}}`);
			expect(get('share-popup').hasAttribute('data-ending-style')).toBe(true);
			expect(focused()).toBe('input');
			expect(get('share-trigger').hasAttribute('data-highlighted')).toBe(true);
			expect(get('input').hasAttribute('data-highlighted')).toBe(false);
		},
	);
});

describe('a filterable submenu of a plain menu', () => {
	it('takes the focus into its input when a key opens it [menu-241, menu-372]', async () => {
		const fixture = await renderPlainParent();
		await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		expect(get('folder-input').hasAttribute('data-highlighted')).toBe(false);
		expect(pointedAt('folder-input')).toBe('documents');
	});

	it.each([
		['Escape', 'menu-371'],
		['ArrowLeft', 'menu-373'],
	])('gives the focus back to its trigger on %s [%s]', async (key) => {
		const fixture = await renderPlainParent();
		await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
		await focusOn(fixture, 'folder-input');
		await press(fixture, `{${key}}`);
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		expect(focused()).toBe('folder-trigger');
		expect(get('folder-trigger').hasAttribute('data-highlighted')).toBe(true);
	});
});
