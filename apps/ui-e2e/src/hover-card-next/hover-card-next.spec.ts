import { checkA11y, expect, gotoStory, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
		region: { enabled: false },
	},
};

test.describe('hover-card-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'hover-card-next--default');
	});

	test('opens when the pointer rests on the link, stays open over the card, and closes after leaving', async ({
		page,
	}) => {
		const card = page.locator('#profile-card');
		await page.locator('#profile-link').hover();
		await expect(card).toBeVisible();
		await checkA11y(page, undefined, a11yRules);

		await page.locator('#card-link').hover();
		await page.waitForTimeout(500);
		await expect(card).toBeVisible();

		await page.mouse.move(5, 5);
		await expect(card).toHaveCount(0);
	});

	test('opens on keyboard focus without taking focus, and closes on Escape', async ({ page }) => {
		const link = page.locator('#profile-link');
		await page.keyboard.press('Tab');
		await expect(link).toBeFocused();
		await expect(page.locator('#profile-card')).toBeVisible();
		await expect(link).toBeFocused();

		await page.keyboard.press('Escape');
		await expect(page.locator('#profile-card')).toHaveCount(0);
		await expect(link).toBeFocused();
	});

	test('the trigger stays a plain link', async ({ page }) => {
		const link = page.locator('#profile-link');
		await expect(link).not.toHaveAttribute('role');
		await expect(link).not.toHaveAttribute('aria-expanded');
		await expect(link).toHaveAttribute('href', '#spartan');
	});
});
