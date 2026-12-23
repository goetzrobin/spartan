import type { ComponentFixture } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';
import { pointedAt, renderFilterParent, renderPlainParent } from './brn-submenu-filter-testing.test';

const FINGER = { width: 10, height: 10, pressure: 0.5 };
const SCREEN_READER = { width: 0.333, height: 0.333, pressure: 0 };

async function pressTrigger(
	fixture: ComponentFixture<unknown>,
	pointerType: string,
	contact: PointerEventInit = FINGER,
): Promise<void> {
	const trigger = get('folder-trigger');
	const init = { bubbles: true, cancelable: true, pointerType, ...contact };
	trigger.dispatchEvent(new PointerEvent('pointerdown', init));
	trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, detail: 1 }));
	await settle(fixture);
	trigger.dispatchEvent(new PointerEvent('pointerup', init));
	trigger.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, detail: 1 }));
	trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
	await until(fixture, () => expect(find('folder-popup')).not.toBeNull());
	await settle(fixture);
}

describe.each([
	['a filterable', renderFilterParent],
	['a plain', renderPlainParent],
] as const)('the trigger of a filterable submenu in %s menu', (_kind, render) => {
	const withoutHover = () =>
		render((host) => {
			host.openOnHover.set(false);
		});

	afterEach(async () => {
		await userEvent.unhover(document.body);
	});

	it.each([
		['mouse', true],
		['touch', false],
		['pen', false],
	])('focuses the input of the submenu after a %s press: %s [menu-363]', async (pointerType, focuses) => {
		const fixture = await withoutHover();
		await pressTrigger(fixture, pointerType);
		expect(focused() === 'folder-input').toBe(focuses);
	});

	it('leaves the input alone after a touch press with hover opening on [menu-364]', async () => {
		const fixture = await render();
		await pressTrigger(fixture, 'touch');
		expect(focused()).not.toBe('folder-input');
	});

	it.each(['mouse', 'touch', 'pen'])(
		'leaves the input alone after a %s press when hover opened the submenu [menu-365]',
		async (pointerType) => {
			const fixture = await render();
			await userEvent.hover(get('folder-trigger'));
			await until(fixture, () => expect(find('folder-popup')).not.toBeNull());
			expect(focused()).not.toBe('folder-input');
			await pressTrigger(fixture, pointerType);
			expect(focused()).not.toBe('folder-input');
		},
	);

	it('enters a submenu hover opened when it is activated without a pointer [menu-366]', async () => {
		const fixture = await render();
		await userEvent.hover(get('folder-trigger'));
		await until(fixture, () => expect(find('folder-popup')).not.toBeNull());
		get('folder-trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
		await until(fixture, () => expect(focused()).toBe('folder-input'));
	});

	it('focuses the input after the press of a screen reader [menu-155, menu-523]', async () => {
		const fixture = await withoutHover();
		await pressTrigger(fixture, 'touch', SCREEN_READER);
		await until(fixture, () => expect(focused()).toBe('folder-input'));
	});
});

describe('a filterable submenu a click opened in a filterable menu', () => {
	it('takes the focus from the input of the menu, which had it until then [menu-359]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.openOnHover.set(false);
		});
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('input')).toBe('folder-trigger');
		expect(get('folder-trigger').getAttribute('tabindex')).toBe('-1');
		expect(focused()).toBe('input');
		await userEvent.click(get('folder-trigger'));
		await until(fixture, () => expect(focused()).toBe('folder-input'));
	});

	it('filters what is typed next, and the menu does not [menu-228]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.openOnHover.set(false);
		});
		await userEvent.click(get('folder-trigger'));
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, 'more');
		expect(get('documents').hidden).toBe(true);
		expect(get('more-trigger').hidden).toBe(false);
		expect(get('folder-trigger').hidden).toBe(false);
		expect(get('rename').hidden).toBe(false);
	});

	it('closes with the menu when Tab leaves it [menu-227]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.openOnHover.set(false);
		});
		await userEvent.click(get('folder-trigger'));
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, '{Tab}');
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(focused()).toBe('outside');
	});
});
