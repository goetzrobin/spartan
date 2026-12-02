import { expect, gotoStory, test } from '../support';

test.describe('popover-next recycled rows', () => {
	test('follow: after scrolling, the popup stays on the reused button and shows its new row', async ({ page }) => {
		await gotoStory(page, 'popover-next--recycled-rows-follow');
		const first = page.locator('[data-slot="0"]');
		await first.click();
		await expect(page.locator('#row-content')).toHaveText('Editing Ada');
		await page.locator('#rows-viewport').evaluate((box) => box.scrollTo(0, 40));
		await expect(first).toHaveAttribute('id', 'row-Grace');
		await expect(page.locator('#row-content')).toHaveText('Editing Grace');
		await expect(first).toHaveAttribute('aria-expanded', 'true');
	});

	test('close: scrolling closes the popup when its button moves to another row', async ({ page }) => {
		await gotoStory(page, 'popover-next--recycled-rows-close');
		await page.locator('[data-slot="0"]').click();
		await expect(page.locator('#row-content')).toHaveText('Editing Ada');
		await page.locator('#rows-viewport').evaluate((box) => box.scrollTo(0, 40));
		await expect(page.locator('#row-content')).toHaveCount(0);
	});
});
