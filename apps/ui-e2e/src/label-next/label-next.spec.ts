import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const A11Y_RULES = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

test.describe('label-next', () => {
	test('has an id generated when none is given, and names the input it wraps [old-lbl-2]', async ({ page }) => {
		await gotoStory(page, 'label-next--default');
		await checkA11y(page, STORY_ROOT, A11Y_RULES);
		const label = page.locator('[hlmLabel]');
		await expect(label).toHaveCount(1);
		await expect(label).toHaveAttribute('id', /^brn-field-label/);
		await expect(label).toHaveAttribute('data-slot', 'label');
		await expect(page.getByRole('textbox', { name: 'E-Mail' })).toHaveCount(1);
	});

	test('keeps the id it is given [old-lbl-1, ng-lbl-2]', async ({ page }) => {
		await gotoStory(page, 'label-next--custom-id');
		await expect(page.locator('[hlmLabel]')).toHaveAttribute('id', 'my-id');
	});

	test('a click on a label with for focuses its input', async ({ page }) => {
		await gotoStory(page, 'label-next--for-attribute');
		await checkA11y(page, STORY_ROOT, A11Y_RULES);
		await page.locator('[hlmLabel]').click();
		await expect(page.getByRole('textbox', { name: 'E-Mail' })).toBeFocused();
	});

	test('a required input inside a label is named by it', async ({ page }) => {
		await gotoStory(page, 'label-next--input-required');
		await checkA11y(page, STORY_ROOT, A11Y_RULES);
		await expect(page.getByRole('textbox', { name: 'E-Mail *' })).toHaveAttribute('required', '');
	});
});
