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

test.describe('popover-next tanstack users', () => {
	const top = '#tanstack-viewport [data-index="0"]';
	const arrived = { timeout: 8000 };

	test('keyed by position, follow: a new signup takes over the open menu', async ({ page }) => {
		await gotoStory(page, 'popover-next--tanstack-keyed-by-position-follow');
		await page.locator('#tanstack-add').click();
		await page.locator(top).click();
		await expect(page.locator('#tanstack-delete')).toHaveText('Delete Radia');
		await expect(page.locator(top)).toHaveAttribute('id', 'actions-zoe-1', arrived);
		await expect(page.locator('#tanstack-delete')).toHaveText('Delete Zoe 1');
		await expect(page.locator(top)).toHaveAttribute('aria-expanded', 'true');
	});

	test('keyed by position, close: a new signup closes the open menu', async ({ page }) => {
		await gotoStory(page, 'popover-next--tanstack-keyed-by-position-close');
		await page.locator('#tanstack-add').click();
		await page.locator(top).click();
		await expect(page.locator('#tanstack-delete')).toHaveText('Delete Radia');
		await expect(page.locator(top)).toHaveAttribute('id', 'actions-zoe-1', arrived);
		await expect(page.locator('#tanstack-delete')).toHaveCount(0);
	});

	test('keyed by user: the menu moves down with its user', async ({ page }) => {
		await gotoStory(page, 'popover-next--tanstack-keyed-by-user');
		await page.locator('#tanstack-add').click();
		const radia = page.locator('#actions-radia');
		await radia.click();
		await expect(radia).toHaveAttribute('data-index', '1', arrived);
		await expect(radia).toHaveAttribute('aria-expanded', 'true');
		await expect(page.locator('#tanstack-delete')).toHaveText('Delete Radia');
	});
});
