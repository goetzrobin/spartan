import type { Locator, Page } from '@playwright/test';
import { checkA11y, expect, gotoStory, test } from '../support';

async function box(locator: Locator) {
	const bounds = await locator.boundingBox();
	if (bounds === null) throw new Error('nothing to measure');
	return bounds;
}

async function size(locator: Locator): Promise<number> {
	return Number(await locator.getAttribute('data-panel-size'));
}

async function cursorOf(page: Page, selector: string): Promise<string> {
	return page.locator(selector).evaluate((element) => getComputedStyle(element).cursor);
}

const moveConfig = { steps: 10 };

async function dragFrom(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
	await page.mouse.move(from.x, from.y);
	await page.mouse.down();
	await page.mouse.move(to.x, to.y, { steps: 5 });
	await page.mouse.up();
}

test.describe('resizable-next', () => {
	test('drags a handle to resize the panels on both sides [rrp-26, rrp-api-6]', async ({ page }) => {
		await gotoStory(page, 'resizable-next--default');
		const handle = page.locator('#outer-handle');
		const one = page.locator('#one');
		await expect(one).toHaveAttribute('data-panel-size', '50');
		const bounds = await box(handle);
		const middle = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };

		await dragFrom(page, middle, { x: middle.x + 100, y: middle.y });
		expect(await size(one)).toBeGreaterThan(65);
		expect(await size(one)).toBeLessThan(75);
		await expect(handle).toHaveAttribute('data-separator', 'hover');

		await dragFrom(page, { x: middle.x + 100, y: middle.y }, { x: 0, y: middle.y });
		await expect(one).toHaveAttribute('data-panel-size', '20');
		await checkA11y(page, '#outer');
	});

	test('resizes a nested vertical group with a vertical drag [rrp-2, rrp-api-1]', async ({ page }) => {
		await gotoStory(page, 'resizable-next--default');
		const handle = page.locator('#inner-handle');
		const two = page.locator('#two');
		await expect(two).toHaveAttribute('data-panel-size', '25');
		await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
		await handle.hover();
		await expect(handle).toHaveCSS('cursor', 'ns-resize');
		const bounds = await box(handle);
		const middle = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
		await dragFrom(page, middle, { x: middle.x, y: middle.y + 50 });
		expect(await size(two)).toBeGreaterThan(45);
	});

	test('moves a focused handle with the arrow keys, Home and End [rrp-19, rrp-23]', async ({ page }) => {
		await gotoStory(page, 'resizable-next--default');
		const handle = page.locator('#outer-handle');
		const one = page.locator('#one');
		await handle.focus();
		await page.keyboard.press('ArrowRight');
		await expect(one).toHaveAttribute('data-panel-size', '55');
		await expect(handle).toHaveAttribute('aria-valuenow', '55');
		await page.keyboard.press('ArrowLeft');
		await page.keyboard.press('ArrowLeft');
		await expect(one).toHaveAttribute('data-panel-size', '45');
		await page.keyboard.press('Home');
		await expect(one).toHaveAttribute('data-panel-size', '20');
		await page.keyboard.press('End');
		await expect(one).toHaveAttribute('data-panel-size', '100');
	});

	test('F6 keeps focus among the handles of the group [rrp-24]', async ({ page }) => {
		await gotoStory(page, 'resizable-next--default');
		await page.locator('#outer-handle').focus();
		await page.keyboard.press('F6');
		await expect(page.locator('#outer-handle')).toBeFocused();
	});

	test('collapses a collapsible panel from a drag and toggles it with Enter [rrp-21, rrp-api-15]', async ({ page }) => {
		await gotoStory(page, 'resizable-next--with-handle');
		const handle = page.locator('#sidebar-handle');
		const sidebar = page.locator('#sidebar');
		await expect(handle.locator('ng-icon')).toBeVisible();
		const bounds = await box(handle);
		const middle = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
		await dragFrom(page, middle, { x: 0, y: middle.y });
		await expect(sidebar).toHaveAttribute('data-panel-size', '0');

		await handle.focus();
		await page.keyboard.press('Enter');
		await expect(sidebar).toHaveAttribute('data-panel-size', '20');
		await page.keyboard.press('Enter');
		await expect(sidebar).toHaveAttribute('data-panel-size', '0');
		await checkA11y(page, '#sidebar-group');
	});

	test('should ignore pointer events that target overlapping higher z-index targets [rrp-44]', async ({ page }) => {
		await gotoStory(page, 'resizable-next--overlap');
		const left = page.locator('#overlap-left');
		const overlay = await box(page.locator('#overlay'));
		const handle = await box(page.locator('#overlap-handle'));
		const x = handle.x + handle.width / 2;
		expect(x).toBeGreaterThan(overlay.x);
		expect(x).toBeLessThan(overlay.x + overlay.width);
		await dragFrom(page, { x, y: overlay.y + overlay.height / 2 }, { x: x - 100, y: overlay.y + overlay.height / 2 });
		await expect(left).toHaveAttribute('data-panel-size', '50');
	});

	test('should allow resizes that originate outside of an overlapping element and then move beneath it [rrp-46]', async ({
		page,
	}) => {
		await gotoStory(page, 'resizable-next--overlap');
		const left = page.locator('#overlap-left');
		const overlay = await box(page.locator('#overlay'));
		const handle = await box(page.locator('#overlap-handle'));
		const x = handle.x + handle.width / 2;
		const below = overlay.y + overlay.height + 40;
		await page.mouse.move(x, below);
		await page.mouse.down();
		await page.mouse.move(x - 20, overlay.y + overlay.height / 2, { steps: 5 });
		await page.mouse.move(x - 100, overlay.y + overlay.height / 2, { steps: 5 });
		await page.mouse.up();
		expect(await size(left)).toBeLessThan(35);
	});

	test('should allow pointer events that target nearby but not overlapping higher z-index targets [rrp-45]', async ({
		page,
	}) => {
		await gotoStory(page, 'resizable-next--stacking');
		const counts = page.locator('#stacking-counts');
		await expect(counts).toHaveText('layoutChange: 1, layoutChanged: 1');

		const separator = await box(page.locator('#stacking-separator'));
		await page.mouse.move(separator.x, separator.y + separator.height);
		await page.mouse.down();
		await page.mouse.move(0, 0);
		await page.mouse.up();
		await expect(counts).toHaveText('layoutChange: 2, layoutChanged: 2');

		const center = await box(page.locator('#stacking-center'));
		const right = await box(page.locator('#stacking-right'));
		const hitArea = { x: center.x + center.width, y: center.y, height: center.height };
		expect(right.x).toBeGreaterThan(hitArea.x);
		await page.mouse.move(hitArea.x, hitArea.y + hitArea.height);
		await page.mouse.down();
		await page.mouse.move(1000, 0);
		await page.mouse.up();
		await expect(counts).toHaveText('layoutChange: 3, layoutChanged: 3');
	});
});

test.describe('resizable-next cursor', () => {
	const outer = '#intersecting-outer';

	test('intersecting [rrp-3]', async ({ page }) => {
		await gotoStory(page, 'resizable-next--intersecting');
		const separator = await box(page.locator('#intersecting-separator'));
		const x = separator.x + separator.width / 2;
		const y = separator.y;
		expect(await cursorOf(page, outer)).toBe('auto');

		await page.mouse.move(x, y, moveConfig);
		expect(await cursorOf(page, outer)).toBe('move');
		expect(await cursorOf(page, '#intersecting-separator')).toBe('move');

		await page.mouse.down();
		await page.mouse.move(1, 1, moveConfig);
		expect(await cursorOf(page, outer)).toBe('se-resize');

		await page.mouse.move(x, 0, moveConfig);
		expect(await cursorOf(page, outer)).toBe('s-resize');

		await page.mouse.move(1000, 1, moveConfig);
		expect(await cursorOf(page, outer)).toBe('sw-resize');

		await page.mouse.move(975, y, moveConfig);
		expect(await cursorOf(page, outer)).toBe('w-resize');

		await page.mouse.move(1000, 600, moveConfig);
		expect(await cursorOf(page, outer)).toBe('nw-resize');

		await page.mouse.move(x, 600, moveConfig);
		expect(await cursorOf(page, outer)).toBe('n-resize');

		await page.mouse.move(1, 600, moveConfig);
		expect(await cursorOf(page, outer)).toBe('ne-resize');

		await page.mouse.move(25, y, moveConfig);
		expect(await cursorOf(page, outer)).toBe('e-resize');

		await page.mouse.move(x, y, moveConfig);
		expect(await cursorOf(page, outer)).toBe('move');
	});

	test('edge case [rrp-4]', async ({ page }) => {
		await gotoStory(page, 'resizable-next--intersecting');
		const separator = await box(page.locator('#intersecting-separator'));
		const x = separator.x + separator.width / 2;
		const y = separator.y;
		expect(await cursorOf(page, outer)).toBe('auto');

		await page.mouse.move(x, y, moveConfig);
		expect(await cursorOf(page, outer)).toBe('move');

		await page.mouse.down();
		await page.mouse.move(x, y - 25, moveConfig);
		expect(await cursorOf(page, outer)).toBe('move');
	});
});
