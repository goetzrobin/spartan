import { expect, gotoStory, test } from '../support';

for (const kind of ['signal', 'reactive', 'template']) {
	test.describe(`popover-next--cancel-close-${kind}-form`, () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, `popover-next--cancel-close-${kind}-form`);
			await page.locator('#edit-trigger').click();
		});

		test('with a dirty form, outside presses and Escape are cancelled, and Save closes', async ({ page }) => {
			await page.locator('#name').fill('Ada');
			await page.mouse.click(5, 5);
			await expect(page.getByRole('dialog')).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(page.getByRole('dialog')).toBeVisible();
			await page.locator('#save').click();
			await expect(page.getByRole('dialog')).toHaveCount(0);
		});

		test('with a pristine form, an outside press closes it, also after a save', async ({ page }) => {
			await page.mouse.click(5, 5);
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await page.locator('#edit-trigger').click();
			await page.locator('#name').fill('Ada');
			await page.locator('#save').click();
			await page.locator('#edit-trigger').click();
			await page.mouse.click(5, 5);
			await expect(page.getByRole('dialog')).toHaveCount(0);
		});
	});
}

test.describe('popover-next--cancel-close-signal-form, the field binding', () => {
	test('a signal-form field inside the moved content binds both ways [ngp-55]', async ({ page }) => {
		await gotoStory(page, 'popover-next--cancel-close-signal-form');
		await page.locator('#edit-trigger').click();
		await expect(page.locator('#name')).toHaveValue('');
		await page.locator('#name').fill('Ada');
		await page.mouse.click(5, 5);
		await expect(page.getByRole('dialog')).toBeVisible();
		await page.locator('#save').click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await page.locator('#edit-trigger').click();
		await expect(page.locator('#name')).toHaveValue('Ada');
		await page.mouse.click(5, 5);
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});
});
