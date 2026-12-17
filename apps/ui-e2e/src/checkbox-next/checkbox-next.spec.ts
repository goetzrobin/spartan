import type { Locator, Page } from '@playwright/test';
import { STORY_ROOT, byText, checkA11y, expect, forceClick, gotoStory, test } from '../support';

const LABEL = /test checkbox/i;

function checkbox(page: Page, name: string | RegExp = LABEL): Locator {
	return page.getByRole('checkbox', { name });
}

async function verifySetup(page: Page, id: string): Promise<void> {
	await checkA11y(page, STORY_ROOT, {
		rules: {
			'page-has-heading-one': { enabled: false },
			'landmark-one-main': { enabled: false },
		},
	});
	await expect(page.getByRole('checkbox')).toHaveCount(1);
	await expect(page.getByRole('checkbox')).toHaveAttribute('type', 'button');
	await expect(page.getByRole('checkbox')).toHaveId(id);
}

async function verify(page: Page, state: 'checked' | 'unchecked' | 'indeterminate'): Promise<void> {
	const aria = { checked: 'true', unchecked: 'false', indeterminate: 'mixed' }[state];
	await expect(checkbox(page)).toHaveAttribute('aria-checked', aria);
	for (const mark of ['checked', 'unchecked', 'indeterminate']) {
		if (mark === state) await expect(page.locator('hlm-checkbox').first()).toHaveAttribute(`data-${mark}`, '');
		else await expect(page.locator('hlm-checkbox').first()).not.toHaveAttribute(`data-${mark}`);
	}
	await expect(page.locator('[data-slot="checkbox-indicator"]')).toHaveCount(state === 'unchecked' ? 0 : 1);
}

async function tabSpace(page: Page, id: string): Promise<void> {
	await verifySetup(page, id);
	await verify(page, 'unchecked');
	await page.keyboard.press('Tab');
	await page.keyboard.press('Space');
	await verify(page, 'checked');
	await page.keyboard.press('Space');
	await verify(page, 'unchecked');
}

async function tabEnterDoesNothing(page: Page): Promise<void> {
	await verify(page, 'unchecked');
	await page.keyboard.press('Tab');
	await expect(page.getByRole('checkbox')).toBeFocused();
	await page.keyboard.press('Enter');
	await verify(page, 'unchecked');
	await page.keyboard.press('Space');
	await verify(page, 'checked');
	await page.keyboard.press('Enter');
	await verify(page, 'checked');
}

async function clickOnLabel(page: Page, id: string): Promise<void> {
	await verifySetup(page, id);
	await verify(page, 'unchecked');
	await byText(page, LABEL).click();
	await verify(page, 'checked');
	await byText(page, LABEL).click();
	await verify(page, 'unchecked');
}

test.describe('checkbox-next', () => {
	test.describe('default', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'checkbox-next--default');
		});

		test('click interactions should render as unchecked, become checked on label click, become unchecked on checkbox click [old-cb-36]', async ({
			page,
		}) => {
			await verifySetup(page, 'testCheckbox');
			await verify(page, 'unchecked');
			await page.getByLabel(LABEL).click();
			await verify(page, 'checked');
			await page.locator('hlm-checkbox').locator('button').click();
			await verify(page, 'unchecked');
		});

		test('[Tab][Space] interactions should render as unchecked, become checked when pressing space, become unchecked when pressing enter space [old-cb-38]', async ({
			page,
		}) => {
			await tabSpace(page, 'testCheckbox');
		});

		test('Enter does not toggle the checkbox [ng-cb-17]', async ({ page }) => {
			await tabEnterDoesNothing(page);
		});

		test('the keyboard shows the focus mark and a pointer click does not [ng-cb-18]', async ({ page }) => {
			const control = checkbox(page);
			await control.click();
			await expect(control).toBeFocused();
			await expect(control).toHaveAttribute('data-focused', '');
			await expect(control).not.toHaveAttribute('data-focus-visible');
			await page.keyboard.press('Shift+Tab');
			await page.keyboard.press('Tab');
			await expect(control).toHaveAttribute('data-focus-visible', '');
		});
	});

	test.describe('inside label', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'checkbox-next--inside-label');
		});

		test('click interactions should render as unchecked, become checked on label click, become unchecked on checkbox click [old-cb-39]', async ({
			page,
		}) => {
			await clickOnLabel(page, 'testCheckbox');
		});

		test('[Tab][Space] interactions should render as unchecked, become checked when pressing space, become unchecked when pressing enter space [old-cb-41]', async ({
			page,
		}) => {
			await tabSpace(page, 'testCheckbox');
		});
	});

	test.describe('labeled with aria-labelledby', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'checkbox-next--labeled-with-aria-labeled-by');
		});

		test('click interactions should render as unchecked, become checked on label click, become unchecked on checkbox click [old-cb-42]', async ({
			page,
		}) => {
			await clickOnLabel(page, 'testCheckboxAria');
		});

		test('[Tab][Space] interactions should render as unchecked, become checked when pressing space, become unchecked when pressing enter space [old-cb-44]', async ({
			page,
		}) => {
			await tabSpace(page, 'testCheckboxAria');
		});
	});

	test.describe('indeterminate', () => {
		test('stays indeterminate through clicks and keys, and shows its mark [ng-cb-19]', async ({ page }) => {
			await gotoStory(page, 'checkbox-next--indeterminate');
			await verifySetup(page, 'testCheckboxIndeterminate');
			await verify(page, 'indeterminate');
			await byText(page, LABEL).click();
			await verify(page, 'indeterminate');
			await page.keyboard.press('Space');
			await verify(page, 'indeterminate');
			await page.keyboard.press('Enter');
			await verify(page, 'indeterminate');
		});
	});

	test.describe('disabled', () => {
		test('disabled checkboxes ignore clicks and are skipped by Tab [ng-cb-20]', async ({ page }) => {
			await gotoStory(page, 'checkbox-next--disabled');
			const first = checkbox(page, 'Disabled Checkbox');
			const second = checkbox(page, 'Disabled Checked Checkbox');
			const third = checkbox(page, 'Enabled Checkbox');
			await expect(first).toBeDisabled();
			await expect(second).toHaveAttribute('aria-checked', 'true');
			await forceClick(page.getByText('Disabled Checkbox', { exact: true }));
			await forceClick(first);
			await expect(first).toHaveAttribute('aria-checked', 'false');
			await page.keyboard.press('Tab');
			await expect(third).toBeFocused();
			await page.keyboard.press('Space');
			await expect(third).toHaveAttribute('aria-checked', 'true');
		});

		test('a form that is disabled disables the checkbox [ng-cb-21]', async ({ page }) => {
			await gotoStory(page, 'checkbox-next--disabled-with-forms');
			const control = page.getByRole('checkbox');
			await control.click();
			await expect(page.getByTestId('value')).toContainText('true');
			await page.getByRole('button', { name: 'Enable or disable checkbox' }).click();
			await expect(control).toBeDisabled();
			await expect(control).toHaveAttribute('data-disabled', '');
			await forceClick(page.getByText('Test Checkbox with Reactive Forms'));
			await forceClick(control);
			await expect(control).toHaveAttribute('aria-checked', 'true');
			await page.getByRole('button', { name: 'Enable or disable checkbox' }).click();
			await control.click();
			await expect(page.getByTestId('value')).toContainText('false');
		});

		test('a read-only checkbox takes focus and does not change [ng-cb-22]', async ({ page }) => {
			await gotoStory(page, 'checkbox-next--read-only');
			const control = page.getByRole('checkbox');
			await page.keyboard.press('Tab');
			await expect(control).toBeFocused();
			await page.keyboard.press('Space');
			await control.click();
			await expect(control).toHaveAttribute('aria-checked', 'true');
			await expect(control).toHaveAttribute('aria-readonly', 'true');
		});
	});

	test.describe('with hint and error', () => {
		test('shows the error after Validate and clears it when ticked [ng-cb-23]', async ({ page }) => {
			await gotoStory(page, 'checkbox-next--with-hint-and-error');
			const control = page.getByRole('checkbox');
			await expect(control).toHaveAccessibleName('I agree to the terms and conditions.');
			await page.getByRole('button', { name: 'Validate' }).click();
			await expect(control).toHaveAttribute('aria-invalid', 'true');
			await expect(control).toHaveAttribute('data-matches-spartan-invalid', 'true');
			await expect(page.getByText('You must accept the terms to continue.')).toBeVisible();
			await control.click();
			await expect(control).not.toHaveAttribute('aria-invalid');
			await page.getByRole('button', { name: 'Reset' }).click();
			await expect(control).toHaveAttribute('aria-checked', 'false');
		});
	});

	test.describe('native form', () => {
		test('blocks an invalid submit, submits value and uncheckedValue, and submits on Enter [ng-cb-24]', async ({
			page,
		}) => {
			await gotoStory(page, 'checkbox-next--native-form');
			const marketing = checkbox(page, 'Marketing emails');
			const terms = checkbox(page, 'Accept terms');
			const submitted = page.getByTestId('submitted');

			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(submitted).toHaveText('nothing submitted');

			await terms.click();
			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(submitted).toHaveText('marketing=no terms=on');

			await marketing.focus();
			await page.keyboard.press('Space');
			await expect(marketing).toHaveAttribute('aria-checked', 'true');
			await page.keyboard.press('Enter');
			await expect(marketing).toHaveAttribute('aria-checked', 'true');
			await expect(submitted).toHaveText('marketing=yes terms=on');
		});
	});

	test.describe('group', () => {
		test('the parent cycles all, none and the last selection, skips the disabled child, and is not submitted [ng-cb-25]', async ({
			page,
		}) => {
			await gotoStory(page, 'checkbox-next--group');
			const parent = checkbox(page, 'All fruits');
			const apple = checkbox(page, 'apple');
			const banana = checkbox(page, 'banana');
			const cherry = checkbox(page, 'cherry');
			const value = page.getByTestId('value');

			await expect(page.getByRole('group', { name: 'Fruits' })).toBeVisible();
			await expect(parent).toHaveAttribute('aria-checked', 'mixed');
			await expect(parent).toHaveAttribute(
				'aria-controls',
				[await apple.getAttribute('id'), await banana.getAttribute('id'), await cherry.getAttribute('id')].join(' '),
			);
			await expect(cherry).toBeDisabled();

			await parent.click();
			await expect(value).toHaveText('apple,banana');
			await expect(parent).toHaveAttribute('aria-checked', 'mixed');
			await expect(cherry).toHaveAttribute('aria-checked', 'false');
			await parent.click();
			await expect(value).toHaveText('none');
			await expect(parent).toHaveAttribute('aria-checked', 'false');
			await parent.click();
			await expect(value).toHaveText('banana');
			await apple.click();
			await expect(value).toHaveText('banana,apple');

			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(page.getByTestId('submitted')).toHaveText('fruit=apple,banana');
		});
	});

	test.describe('controlled', () => {
		test('a canceled change leaves the checkbox as it was, and an allowed one goes through [ng-cb-26]', async ({
			page,
		}) => {
			await gotoStory(page, 'checkbox-next--controlled');
			const keep = checkbox(page, 'Keep me signed in');
			await expect(keep).toHaveAttribute('aria-checked', 'true');
			await keep.click();
			await expect(page.getByTestId('asked')).toHaveText('asked 1 times');
			await expect(keep).toHaveAttribute('aria-checked', 'true');
			await checkbox(page, 'Allow signing out').click();
			await keep.click();
			await expect(page.getByTestId('asked')).toHaveText('asked 2 times');
			await expect(keep).toHaveAttribute('aria-checked', 'false');
		});
	});
});
