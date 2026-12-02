import type { Locator, Page } from '@playwright/test';
import { expect, gotoStory, test } from '../support';

async function centre(locator: Locator): Promise<{ x: number; y: number }> {
	const box = await locator.boundingBox();
	if (!box) throw new Error('No box for the locator');
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function hover(page: Page, locator: Locator): Promise<void> {
	const { x, y } = await centre(locator);
	await page.mouse.move(x, y, { steps: 4 });
}

test.describe('popover-next--hover', () => {
	test.beforeEach(async ({ page }) => {
		await page.clock.install();
		await gotoStory(page, 'popover-next--hover');
		await page.mouse.move(5, 5);
	});

	test('opens after the delay, not before', async ({ page }) => {
		await hover(page, page.locator('#slow-trigger'));
		await page.clock.runFor(500);
		expect(await page.getByRole('dialog').count()).toBe(0);
		await page.clock.runFor(600);
		await expect(page.locator('#slow-content')).toBeVisible();
	});

	test('stays open while the pointer crosses into the popup', async ({ page }) => {
		await hover(page, page.locator('#hover-trigger'));
		await page.clock.runFor(350);
		const link = page.locator('#hover-link');
		await expect(link).toBeVisible();
		const trigger = await page.locator('#hover-trigger').boundingBox();
		const content = await page.locator('hlm-popover-content').boundingBox();
		if (!trigger || !content) throw new Error('No box for the trigger or the popup');
		await page.mouse.move(trigger.x + trigger.width / 2, (trigger.y + trigger.height + content.y) / 2);
		await page.clock.runFor(200);
		await hover(page, link);
		await page.clock.runFor(500);
		await expect(link).toBeVisible();
	});

	test('closes after closeDelay once the pointer leaves', async ({ page }) => {
		await hover(page, page.locator('#slow-trigger'));
		await page.clock.runFor(1100);
		await expect(page.locator('#slow-content')).toBeVisible();
		await page.mouse.move(5, 5, { steps: 4 });
		await page.clock.runFor(250);
		expect(await page.locator('#slow-content').isVisible()).toBe(true);
		await page.clock.runFor(350);
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});

	test('a click on the trigger keeps it open after the pointer leaves', async ({ page }) => {
		const trigger = page.locator('#hover-trigger');
		const { x, y } = await centre(trigger);
		await hover(page, trigger);
		await page.clock.runFor(350);
		await page.mouse.click(x, y);
		await page.mouse.move(5, 5, { steps: 4 });
		await page.clock.runFor(500);
		await expect(page.getByRole('dialog')).toBeVisible();
	});

	test('a touch pointer entering the trigger does not open it', async ({ page }) => {
		await page.locator('#hover-trigger').dispatchEvent('pointerenter', { pointerType: 'touch' });
		await page.clock.runFor(1000);
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});
});
