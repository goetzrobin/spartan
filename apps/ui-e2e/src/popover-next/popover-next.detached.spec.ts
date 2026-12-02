import { expect, gotoStory, test } from '../support';

test.describe('popover-next--detached-triggers', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'popover-next--detached-triggers');
	});

	test('each trigger outside the popover opens the one popup next to itself [detached-conformance-5]', async ({
		page,
	}) => {
		for (const id of ['detached-bold', 'detached-link']) {
			const trigger = page.locator(`#${id}`);
			await trigger.click();
			const content = page.locator('#detached-content');
			await expect(content).toBeVisible();
			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			await expect(page.getByRole('dialog')).toHaveCount(1);
			const [box, anchor] = await Promise.all([content.boundingBox(), trigger.boundingBox()]);
			expect(Math.abs((box?.y ?? 0) - ((anchor?.y ?? 0) + (anchor?.height ?? 0)))).toBeLessThan(16);
		}
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});
});
