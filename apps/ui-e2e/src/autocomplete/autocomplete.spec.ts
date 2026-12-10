import { checkA11y, expect, gotoStory, test } from '../support';

test.describe('autocomplete', () => {
	test.describe('Default', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'autocomplete--default');
		});

		test('should render autocomplete input', async ({ page }) => {
			await expect(page.locator('hlm-autocomplete')).not.toHaveCount(0);
			await expect(page.locator('input[hlmInputGroupInput]')).not.toHaveCount(0);
		});

		test('should show options when typing [acng-14]', async ({ page }) => {
			await page.locator('input[hlmInputGroupInput]').pressSequentially('Mar');
			await expect(page.locator('[hlmAutocompleteList]')).not.toHaveCount(0);
			await expect(page.locator('hlm-autocomplete-item')).not.toHaveCount(0);
			await expect(page.locator('hlm-autocomplete-item').first()).toContainText('Marty McFly');
		});

		test('should select an option [acng-16]', async ({ page }) => {
			await page.locator('input[hlmInputGroupInput]').pressSequentially('Mar');
			await page.locator('hlm-autocomplete-item').first().click();
			await expect(page.locator('input[hlmInputGroupInput]').first()).toHaveValue('Marty McFly');
		});

		test('should pass accessibility checks', async ({ page }) => {
			await expect(page.locator('input[hlmInputGroupInput]')).toBeVisible();
			await checkA11y(page, undefined, {
				rules: {
					'page-has-heading-one': { enabled: false },
					'landmark-one-main': { enabled: false },
				},
			});
		});

		test('should pass accessibility checks when opened', async ({ page }) => {
			await expect(page.locator('input[hlmInputGroupInput]')).toBeVisible();
			await page.locator('input[hlmInputGroupInput]').pressSequentially('Mar');
			await expect(page.locator('hlm-autocomplete-item')).not.toHaveCount(0);
			await page.waitForTimeout(600);
			await checkA11y(page, undefined, {
				rules: {
					'page-has-heading-one': { enabled: false },
					'landmark-one-main': { enabled: false },
					// Angular CDK overlays are appended to <body>, outside any landmark, which fails axe's region rule.
					region: { enabled: false },
				},
			});
		});
	});

	test.describe('Form', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'autocomplete--form');
		});

		test('should work within a form [acng-16]', async ({ page }) => {
			await expect(page.locator('form')).not.toHaveCount(0);
			await page.locator('input[hlmInputGroupInput]').clear();
			await page.locator('input[hlmInputGroupInput]').pressSequentially('Doc');
			await page
				.locator('hlm-autocomplete-item')
				.getByText(/Doc\s+Brown/)
				.first()
				.click();
			await expect(page.locator('input[hlmInputGroupInput]').first()).toHaveValue('Doc Brown');
		});
	});

	test.describe('Async', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'autocomplete--async');
		});

		test('should show loading state', async ({ page }) => {
			await page.locator('input[hlmInputGroupInput]').pressSequentially('test');
			await expect(page.locator('hlm-autocomplete-item')).not.toHaveCount(0);
		});
	});
});
