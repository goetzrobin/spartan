import type { Locator, Page } from '@playwright/test';
import { STORY_ROOT, byText, checkA11y, expect, gotoStory, test } from '../support';

const A11Y = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

function radio(page: Page, name: string): Locator {
	return page.getByRole('radio', { name, exact: true });
}

async function expectChecked(page: Page, names: string[], checked: string | null): Promise<void> {
	for (const name of names) {
		await expect(radio(page, name)).toHaveAttribute('aria-checked', String(name === checked));
	}
}

test.describe('radio-group-next', () => {
	test.describe('default', () => {
		const VERSIONS = ['v16.1.4', 'v16.0.0', 'v15.8.0', 'v15.2.0'];

		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'radio-group-next--default');
		});

		test('\n    1. should display default version.\n    2. should update based on click of outside button setting to 16.0.0.\n    3. should uncheck all checked radios when reset to none.\n    4. should check correct version when clicked on 15.8.0 radio\n    5. should not change when clicked on disabled radio\n     [old-rad-8]', async ({
			page,
		}) => {
			await checkA11y(page, STORY_ROOT, A11Y);

			await expect(page.getByTestId('currentVersion')).toHaveText('16.1.4');
			await expectChecked(page, VERSIONS, 'v16.1.4');
			await byText(page, 'Set to v16.0.0').click();
			await expect(page.getByTestId('currentVersion')).toHaveText('16.0.0');
			await expect(page.getByLabel('v16.0.0', { exact: true })).toBeChecked();
			await byText(page, 'Reset').click();
			await expect(page.getByTestId('currentVersion')).toHaveText('none');
			await expectChecked(page, VERSIONS, null);
			await byText(page, 'v15.8.0').click();
			await expectChecked(page, VERSIONS, 'v15.8.0');
			await expect(page.getByTestId('currentVersion')).toHaveText('15.8.0');
			await byText(page, 'v15.2.0').click({ force: true });
			await expectChecked(page, VERSIONS, 'v15.8.0');
			await expect(page.getByTestId('currentVersion')).toHaveText('15.8.0');
		});

		test('\n    1. should display default version.\n    2. should focus first radio when tabbed in.\n    3. should jump to next button when tabbed out and set version correctly when enter is hit on it\n    4. should jump to newly selected radio when focus moved back to group\n    5. should move checked radio with up and down arrows.\n    6. should move checked radio with left and right arrows.\n    5. should not move to disabled radio\n     [old-rad-9]', async ({
			page,
		}) => {
			await expect(page.getByTestId('currentVersion')).toHaveText('16.1.4');
			await page.keyboard.press('Tab');
			await expect(radio(page, 'v16.1.4')).toBeFocused();
			await page.keyboard.press('Tab');
			await expect(byText(page, 'Set to v16.0.0')).toBeFocused();
			await page.keyboard.press('Enter');
			await expect(page.getByTestId('currentVersion')).toHaveText('16.0.0');
			await expect(radio(page, 'v16.0.0')).toBeChecked();
			await page.keyboard.press('Shift+Tab');
			await expect(radio(page, 'v16.0.0')).toBeFocused();
			await page.keyboard.press('ArrowUp');
			await expect(radio(page, 'v16.1.4')).toBeFocused();
			await expect(radio(page, 'v16.1.4')).toBeChecked();
			await page.keyboard.press('ArrowDown');
			await expect(radio(page, 'v16.0.0')).toBeChecked();
			await expect(radio(page, 'v16.0.0')).toBeFocused();
			await page.keyboard.press('ArrowLeft');
			await expect(radio(page, 'v16.1.4')).toBeFocused();
			await expect(radio(page, 'v16.1.4')).toBeChecked();
			await page.keyboard.press('ArrowRight');
			await expect(radio(page, 'v16.0.0')).toBeChecked();
			await expect(radio(page, 'v16.0.0')).toBeFocused();
			await page.keyboard.press('ArrowDown');
			await page.keyboard.press('ArrowDown');

			await expect(radio(page, 'v15.2.0')).not.toBeFocused();
			await expect(radio(page, 'v15.2.0')).toBeDisabled();
			await expect(radio(page, 'v16.1.4')).toBeFocused();
			await expect(radio(page, 'v16.1.4')).toBeChecked();
			await expect(page.getByTestId('currentVersion')).toHaveText('16.1.4');
		});

		test('shows the indicator only in the checked radio and a focus ring only for the keyboard', async ({ page }) => {
			const indicators = page.locator('[data-slot="radio-group-indicator"]');
			await expect(indicators).toHaveCount(1);
			await expect(radio(page, 'v16.1.4').locator('[data-slot="radio-group-indicator"]')).toBeVisible();
			await radio(page, 'v16.0.0').click();
			await expect(radio(page, 'v16.0.0').locator('[data-slot="radio-group-indicator"]')).toBeVisible();
			await expect(indicators).toHaveCount(1);
			await expect(radio(page, 'v16.0.0')).not.toHaveAttribute('data-focus-visible');
			await page.keyboard.press('ArrowDown');
			await expect(radio(page, 'v15.8.0')).toHaveAttribute('data-focus-visible', '');
			await expect(page.getByRole('radiogroup')).toHaveAttribute('data-focus-visible', '');
		});
	});

	test.describe('labelFor', () => {
		const NAMES = ['Default', 'Comfortable', 'Compact', 'Disabled'];

		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'radio-group-next--label-for');
		});

		test('should check the option when clicking the label [old-rad-10]', async ({ page }) => {
			await checkA11y(page, STORY_ROOT, A11Y);
			await expect(page.locator('#default-radio')).toHaveCount(1);
			await byText(page, 'Default').click();
			await expect(page.getByLabel('Default', { exact: true })).toBeChecked();
			await byText(page, 'Comfortable').click();
			await expect(page.getByLabel('Comfortable', { exact: true })).toBeChecked();
			await byText(page, 'Compact').click();
			await expectChecked(page, NAMES, 'Compact');
			await byText(page, 'Disabled').click({ force: true });
			await expectChecked(page, NAMES, 'Compact');
			await expect(radio(page, 'Disabled')).toBeDisabled();
		});
	});

	test('horizontal: only the left and right arrow keys move the selection', async ({ page }) => {
		await gotoStory(page, 'radio-group-next--horizontal');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expect(page.getByRole('radiogroup')).toHaveAttribute('aria-orientation', 'horizontal');
		await page.keyboard.press('Tab');
		await expect(radio(page, 'Center')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowUp');
		await expect(radio(page, 'Center')).toBeFocused();
		await expect(radio(page, 'Center')).toBeChecked();
		await page.keyboard.press('ArrowRight');
		await expect(radio(page, 'Right')).toBeChecked();
		await page.keyboard.press('ArrowRight');
		await expect(radio(page, 'Left')).toBeChecked();
		await expect(radio(page, 'Left')).toBeFocused();
	});

	test('disabled: nothing can be checked and Tab skips the group', async ({ page }) => {
		await gotoStory(page, 'radio-group-next--disabled');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expect(page.getByRole('radiogroup')).toHaveAttribute('aria-disabled', 'true');
		await byText(page, 'Free').click({ force: true });
		await expectChecked(page, ['Free', 'Pro'], 'Pro');
		await page.keyboard.press('Tab');
		await expect(radio(page, 'Free')).not.toBeFocused();
		await expect(radio(page, 'Pro')).not.toBeFocused();
	});

	test('read-only: the focus moves and the value stays', async ({ page }) => {
		await gotoStory(page, 'radio-group-next--read-only');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expect(page.getByRole('radiogroup')).toHaveAttribute('aria-readonly', 'true');
		await page.keyboard.press('Tab');
		await expect(radio(page, 'Pro')).toBeFocused();
		await page.keyboard.press('ArrowUp');
		await expect(radio(page, 'Free')).toBeFocused();
		await byText(page, 'Free').click();
		await expectChecked(page, ['Free', 'Pro'], 'Pro');
	});

	test('with hint and error: the group and its radios follow the form control', async ({ page }) => {
		await gotoStory(page, 'radio-group-next--with-hint-and-error');
		const group = page.getByRole('radiogroup');
		await expect(group).not.toHaveAttribute('aria-invalid');
		await byText(page, 'Validate').click();
		await expect(group).toHaveAttribute('aria-invalid', 'true');
		await expect(radio(page, 'Monthly - $9.99')).toHaveAttribute('aria-invalid', 'true');
		await checkA11y(page, STORY_ROOT, A11Y);
		await byText(page, 'Annual - $99.99').click();
		await expect(radio(page, 'Annual - $99.99')).toBeChecked();
		await expect(group).not.toHaveAttribute('aria-invalid');
		await byText(page, 'Reset').click();
		await expectChecked(page, ['Monthly - $9.99', 'Annual - $99.99', 'Lifetime - $299.99'], null);
	});

	test('native form: a required group blocks the submit until a radio is chosen, and a reset keeps the choice', async ({
		page,
	}) => {
		await gotoStory(page, 'radio-group-next--native-form');
		await checkA11y(page, STORY_ROOT, A11Y);
		await byText(page, 'Submit').click();
		await expect(page.getByTestId('submitted')).toHaveText('nothing submitted');
		await expect(radio(page, 'small')).toBeFocused();
		await byText(page, 'medium').click();
		await byText(page, 'Submit').click();
		await expect(page.getByTestId('submitted')).toHaveText('size=medium');
		await byText(page, 'Reset').click();
		await expect(radio(page, 'medium')).toBeChecked();
		await byText(page, 'Submit').click();
		await expect(page.getByTestId('submitted')).toHaveText('size=medium');
	});

	test('controlled: a canceled change leaves the checked radio, by click and by arrow key', async ({ page }) => {
		await gotoStory(page, 'radio-group-next--controlled');
		const NAMES = ['free', 'pro', 'enterprise'];
		await byText(page, 'pro').click();
		await expectChecked(page, NAMES, 'pro');
		await byText(page, 'enterprise').click();
		await expectChecked(page, NAMES, 'pro');
		await expect(page.getByTestId('asked')).toHaveText('asked 2 times, enterprise refused');
		await radio(page, 'pro').focus();
		await page.keyboard.press('ArrowDown');
		await expect(radio(page, 'enterprise')).toBeFocused();
		await expectChecked(page, NAMES, 'pro');
		await expect(page.getByTestId('asked')).toHaveText('asked 3 times, enterprise refused');
	});
});
