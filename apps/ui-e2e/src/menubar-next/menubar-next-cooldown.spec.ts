import { expect, gotoStory, test } from '../support';

test.describe('menubar-next--cooldown', () => {
	test.beforeEach(async ({ page }) => {
		await page.clock.install();
		await gotoStory(page, 'menubar-next--cooldown');
		await page.mouse.move(5, 5);
	});

	test.afterEach(async ({ page }) => {
		await page.clock.resume();
	});

	test('opens a hovered sibling at once inside the cooldown, and leaves one closed after it', async ({ page }) => {
		await page.locator('#file').click();
		await expect(page.locator('#file-menu')).toHaveAttribute('data-open', '');
		await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
		await page.keyboard.press('Escape');
		await page.clock.runFor(100);
		await page.locator('#edit').hover();
		await page.clock.runFor(100);
		const edit = page.locator('#edit-menu');
		await expect(edit).toHaveAttribute('data-open', '');
		await expect(edit).toHaveAttribute('data-instant', 'group');

		await page.keyboard.press('Escape');
		await page.mouse.move(5, 5);
		await page.clock.runFor(1000);
		await page.locator('#view').hover();
		await page.clock.runFor(100);
		await expect(page.locator('#view')).toHaveAttribute('aria-expanded', 'false');
		await expect(page.locator('#view-menu')).toHaveCount(0);
	});
});
