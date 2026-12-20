import { expect, gotoStory, settle, test } from '../support';

test.describe('toast-next countdown bar', () => {
	test('runs the bar over --toast-duration and stops it while data-paused is set', async ({ page }) => {
		await gotoStory(page, 'toast-next--countdown-bar');
		await page.getByTestId('show').click();
		await settle(page);

		const toast = page.getByTestId('toast');
		const bar = page.getByTestId('countdown');
		const playState = () => bar.evaluate((element) => getComputedStyle(element).animationPlayState);
		const duration = () => bar.evaluate((element) => getComputedStyle(element).animationDuration);

		await expect(toast).toHaveCount(1);
		expect(await toast.evaluate((element) => element.style.getPropertyValue('--toast-duration'))).toBe('5000ms');
		expect(await duration()).toBe('5s');
		await expect(toast).not.toHaveAttribute('data-paused');
		expect(await playState()).toBe('running');

		await toast.hover();
		await expect(toast).toHaveAttribute('data-paused', '');
		expect(await playState()).toBe('paused');

		await page.mouse.move(5, 5);
		await expect(toast).not.toHaveAttribute('data-paused');
		expect(await playState()).toBe('running');
	});
});
