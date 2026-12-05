import { checkA11y, expect, gotoStory, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

test.describe('dialog-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'dialog-next--default');
		await page.locator('#edit-profile').click();
		await expect(page.getByRole('dialog')).toBeVisible();
	});

	test('opens centered over a backdrop, labelled by its title, with focus on the first field', async ({ page }) => {
		const dialog = page.getByRole('dialog', { name: 'Edit profile' });
		await expect(dialog).toHaveAttribute('aria-modal', 'true');
		await expect(page.locator('#profile-name')).toBeFocused();
		await expect.poll(() => dialog.evaluate((element) => element.getAnimations().length)).toBe(0);

		const box = await dialog.boundingBox();
		const viewport = page.viewportSize();
		if (box === null || viewport === null) throw new Error('nothing to measure');
		expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(1);
		expect(Math.abs(box.y + box.height / 2 - viewport.height / 2)).toBeLessThan(1);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCSS('background-color', /0\.1\)|0\.5\)|0\.3\)/);
		await checkA11y(page, undefined, a11yRules);
	});

	test('keeps Tab inside and the page behind it out of reach', async ({ page }) => {
		const dialog = page.getByRole('dialog');
		for (let presses = 0; presses < 6; presses++) {
			await page.keyboard.press('Tab');
			expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
		}
		expect(await page.locator('#edit-profile').evaluate((element) => element.closest('[inert]') !== null)).toBe(true);
	});

	test('closes on Escape, on the backdrop, and from its close buttons, and gives focus back', async ({ page }) => {
		const dialog = page.getByRole('dialog');
		const trigger = page.locator('#edit-profile');

		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await trigger.click();
		await expect(dialog).toBeVisible();
		await page.mouse.click(10, 10);
		await expect(dialog).toHaveCount(0);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);

		await trigger.click();
		await dialog.getByRole('button', { name: 'Close' }).click();
		await expect(dialog).toHaveCount(0);

		await trigger.click();
		await page.locator('#cancel').click();
		await expect(dialog).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});
});
