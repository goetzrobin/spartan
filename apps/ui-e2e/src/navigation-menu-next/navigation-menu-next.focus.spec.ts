import { expect, gotoStory, test } from '../support';

test.describe('navigation-menu-next final focus', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'navigation-menu-next--default');
	});

	test('a press on empty page space closes the menu and leaves focus off the trigger, as in Base UI', async ({
		page,
	}) => {
		await page.locator('#products').click();
		await expect(page.locator('#analytics')).toBeVisible();
		await page.mouse.move(10, 600, { steps: 5 });
		await page.mouse.click(10, 600);
		await expect(page.locator('#popup')).toHaveCount(0);
		await expect(page.locator('#products')).not.toBeFocused();
		expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
	});

	test('Escape from inside the content closes the menu and returns focus to the trigger', async ({ page }) => {
		await page.locator('#docs').click();
		await expect(page.locator('#guide')).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(page.locator('#popup')).toHaveCount(0);
		await expect(page.locator('#docs')).toBeFocused();
	});
});
