import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const PAGE_RULES = {
	'page-has-heading-one': { enabled: false },
	'landmark-one-main': { enabled: false },
};

test.describe('message-scroller-next', () => {
	test('opens at the end, shows the end button after a scroll up and jumps back on click', async ({ page }) => {
		await gotoStory(page, 'message-scroller-next--auto-scroll');
		await checkA11y(page, STORY_ROOT, { rules: PAGE_RULES });

		const viewport = page.locator('[data-slot="message-scroller-viewport"]');
		const button = page.locator('[data-slot="message-scroller-button"]');
		const distanceToEnd = () =>
			viewport.evaluate((element) => element.scrollHeight - element.clientHeight - element.scrollTop);

		await expect.poll(distanceToEnd).toBeLessThanOrEqual(1);
		await expect(button).toHaveAttribute('data-active', 'false');

		await viewport.hover();
		await page.mouse.wheel(0, -400);
		await expect(button).toHaveAttribute('data-active', 'true');

		await button.click();
		await expect.poll(distanceToEnd).toBeLessThanOrEqual(1);
		await expect(button).toHaveAttribute('data-active', 'false');
	});

	test('opens at the first message with defaultScrollPosition start', async ({ page }) => {
		await gotoStory(page, 'message-scroller-next--opening-start');
		await checkA11y(page, STORY_ROOT, { rules: PAGE_RULES });

		const viewport = page.locator('[data-slot="message-scroller-viewport"]');
		await expect(page.locator('[data-slot="message-scroller-content"]')).toHaveAttribute('role', 'log');
		await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(0);
		await expect(viewport).toHaveAttribute('data-scrollable', 'end');
	});
});
