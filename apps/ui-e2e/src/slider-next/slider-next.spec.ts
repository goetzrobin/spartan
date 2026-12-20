import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const A11Y = { rules: { 'page-has-heading-one': { enabled: false }, 'landmark-one-main': { enabled: false } } };

test.describe('slider-next', () => {
	for (const story of ['default', 'range', 'vertical', 'disabled']) {
		test(`has no accessibility violations: ${story}`, async ({ page }) => {
			await gotoStory(page, `slider-next--${story}`);
			await checkA11y(page, STORY_ROOT, A11Y);
		});
	}

	test('moves the thumb with the keyboard and a press on the track', async ({ page }) => {
		await gotoStory(page, 'slider-next--default');
		const slider = page.getByRole('slider', { name: 'Volume' });
		await expect(slider).toHaveAttribute('aria-valuenow', '50');
		await slider.focus();
		await page.keyboard.press('ArrowRight');
		await expect(slider).toHaveAttribute('aria-valuenow', '51');
		await page.keyboard.press('End');
		await expect(slider).toHaveAttribute('aria-valuenow', '100');
		const control = page.locator('[data-brn-slider-control]');
		const box = await control.boundingBox();
		if (box === null) throw new Error('the control has no box');
		await page.mouse.click(box.x + 2, box.y + box.height / 2);
		await expect(slider).toHaveAttribute('aria-valuenow', '0');
	});

	test('names the range thumbs and keeps the disabled slider still', async ({ page }) => {
		await gotoStory(page, 'slider-next--range');
		const thumbs = page.getByRole('slider');
		await expect(thumbs.nth(0)).toHaveAttribute('aria-valuetext', '25 start range');
		await expect(thumbs.nth(1)).toHaveAttribute('aria-valuetext', '75 end range');
		await gotoStory(page, 'slider-next--disabled');
		await expect(page.getByRole('slider')).toBeDisabled();
	});
});
