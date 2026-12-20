import { expect, gotoStory, settle, test } from '../support';

test.describe('toast-next docs stories', () => {
	test('keeps a toast with an empty swipeDirection open after a long drag', async ({ page }) => {
		await gotoStory(page, 'toast-next--not-dismissible-by-swipe');
		await page.getByTestId('show').click();
		await settle(page);
		const toast = page.getByTestId('toast');
		const box = await toast.boundingBox();
		if (box === null) throw new Error('the toast has no box');
		const x = box.x + box.width / 2;
		const y = box.y + box.height / 2;

		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x, y + 120, { steps: 8 });
		await expect(toast).not.toHaveAttribute('data-swiping');
		await page.mouse.move(x + 120, y + 120, { steps: 8 });
		await page.mouse.up();

		await expect(toast).toHaveCount(1);
		await expect(toast).not.toHaveAttribute('data-ending-style');
		await toast.hover();
		await page.getByTestId('close').click();
		await expect(toast).toHaveCount(0);
	});

	test('shows the toasts where the viewport classes place it', async ({ page }) => {
		await gotoStory(page, 'toast-next--top-center');
		await page.getByTestId('show').click();
		await settle(page);
		const viewport = await page.getByTestId('viewport').boundingBox();
		const toast = await page.getByTestId('toast').boundingBox();
		const width = page.viewportSize()?.width ?? 0;
		if (viewport === null || toast === null) throw new Error('the viewport or the toast has no box');

		expect(viewport.y).toBeLessThan(40);
		expect(Math.abs(viewport.x + viewport.width / 2 - width / 2)).toBeLessThan(2);
		expect(toast.y).toBeLessThan(200);
	});
});
