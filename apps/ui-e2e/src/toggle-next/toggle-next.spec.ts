import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

test.describe('toggle-next', () => {
	test('a click switches a toggle on and off, and the pressed state is painted [tgl-3, ngtgl-2, ngtgl-14]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-next--default');
		await checkA11y(page, STORY_ROOT);
		const toggle = page.locator('#regular');
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
		await expect(toggle).toHaveAttribute('data-state', 'off');
		await page.mouse.move(0, 0);
		await expect(toggle).toHaveCSS('background-color', TRANSPARENT);

		await toggle.click();
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
		await expect(toggle).toHaveAttribute('data-state', 'on');
		await expect(toggle).toHaveAttribute('data-pressed', '');
		await page.mouse.move(0, 0);
		await expect(toggle).not.toHaveCSS('background-color', TRANSPARENT);
		await checkA11y(page, STORY_ROOT);

		await toggle.click();
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
		await page.mouse.move(0, 0);
		await expect(toggle).toHaveCSS('background-color', TRANSPARENT);
	});

	test('Enter and Space on the focused toggle switch its state [ng-tgl-1]', async ({ page }) => {
		await gotoStory(page, 'toggle-next--default');
		const toggle = page.locator('#small');
		await toggle.focus();
		await page.keyboard.press('Enter');
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
		await page.keyboard.press('Space');
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
		await page.keyboard.press('Tab');
		await expect(page.locator('#regular')).toBeFocused();
	});

	test('a disabled toggle cannot be pressed or focused [tgl-7, ngtgl-3]', async ({ page }) => {
		await gotoStory(page, 'toggle-next--default');
		const toggle = page.locator('#disabled');
		await expect(toggle).toBeDisabled();
		await expect(toggle).toHaveAttribute('data-disabled', '');
		await toggle.click({ force: true });
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');

		await page.locator('#outline').focus();
		await page.keyboard.press('Tab');
		await expect(toggle).not.toBeFocused();
	});

	test('a toggle with defaultPressed starts on, and a cancelled change leaves the toggle as it was [tgl-5, ngtgl-17, ngtgl-19]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-next--pressed-and-cancelled');
		await checkA11y(page, STORY_ROOT);
		const startsOn = page.locator('#starts-on');
		await expect(startsOn).toHaveAttribute('aria-pressed', 'true');
		await startsOn.click();
		await expect(startsOn).toHaveAttribute('aria-pressed', 'false');

		const locked = page.locator('#locked');
		await locked.click();
		await locked.click();
		await expect(locked).toHaveAttribute('aria-pressed', 'false');

		const lockedOn = page.locator('#locked-on');
		await lockedOn.click();
		await expect(lockedOn).toHaveAttribute('aria-pressed', 'true');
		await expect(startsOn).toHaveAttribute('aria-pressed', 'false');
	});

	test('toggles with text switch on a click', async ({ page }) => {
		await gotoStory(page, 'toggle-next--with-text');
		await checkA11y(page, STORY_ROOT);
		const first = page.getByRole('button', { name: 'Italic' }).first();
		await first.click();
		await expect(first).toHaveAttribute('aria-pressed', 'true');
	});
});
