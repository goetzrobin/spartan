import type { Locator } from '@playwright/test';
import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const A11Y_RULES = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

const heightOf = (textarea: Locator) => textarea.evaluate((element) => element.getBoundingClientRect().height);

test.describe('textarea-next', () => {
	test('default: is a named text box that takes several lines', async ({ page }) => {
		await gotoStory(page, 'textarea-next--default');
		await checkA11y(page, STORY_ROOT, A11Y_RULES);
		const textarea = page.getByRole('textbox', { name: 'Message' });
		await expect(textarea).toHaveAttribute('data-slot', 'textarea');
		await expect(textarea).not.toHaveAttribute('data-filled');

		await textarea.pressSequentially('First line\nSecond line');
		await expect(textarea).toHaveValue('First line\nSecond line');
		await expect(textarea).toHaveAttribute('data-filled', '');
		await expect(textarea).toHaveAttribute('data-focused', '');
		await expect(textarea).toHaveAttribute('data-dirty', '');

		await page.keyboard.press('Tab');
		await expect(textarea).not.toHaveAttribute('data-focused');
		await expect(textarea).toHaveAttribute('data-touched', '');
	});

	test('default: grows with its content [ng-ta-10]', async ({ page }) => {
		await gotoStory(page, 'textarea-next--default');
		const textarea = page.getByRole('textbox', { name: 'Message' });
		const empty = await heightOf(textarea);

		await textarea.pressSequentially('1\n2\n3\n4\n5\n6');
		const sixLines = await heightOf(textarea);
		expect(sixLines).toBeGreaterThan(empty);

		await textarea.pressSequentially('\n7\n8');
		expect(await heightOf(textarea)).toBeGreaterThan(sixLines);
		expect(await textarea.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(true);

		await textarea.fill('');
		expect(await heightOf(textarea)).toBe(empty);
	});

	test('disabled: the textarea is disabled and marked so', async ({ page }) => {
		await gotoStory(page, 'textarea-next--disabled');
		const textarea = page.getByRole('textbox', { name: 'Message' });
		await expect(textarea).toBeDisabled();
		await expect(textarea).toHaveAttribute('data-disabled', '');
	});

	test('required: an ngModel textarea reports itself invalid only once touched', async ({ page }) => {
		await gotoStory(page, 'textarea-next--required');
		const textarea = page.getByRole('textbox', { name: 'Message *' });
		await expect(textarea).not.toHaveAttribute('aria-invalid');

		await textarea.click();
		await page.keyboard.press('Tab');
		await expect(textarea).toHaveAttribute('data-touched', '');
		await expect(textarea).toHaveAttribute('aria-invalid', 'true');
		await expect(textarea).toHaveAttribute('data-invalid', '');

		await textarea.pressSequentially('Hello');
		await expect(textarea).not.toHaveAttribute('aria-invalid');
		await expect(textarea).toHaveAttribute('data-valid', '');
	});

	test('error: an explicit aria-invalid is kept', async ({ page }) => {
		await gotoStory(page, 'textarea-next--error');
		await expect(page.getByRole('textbox', { name: 'Message' })).toHaveAttribute('aria-invalid', 'true');
	});

	test('with hint and error: the error shows after the field was left and Reset hides it', async ({ page }) => {
		await gotoStory(page, 'textarea-next--with-hint-and-error');
		await checkA11y(page, STORY_ROOT, A11Y_RULES);
		const textarea = page.getByLabel('Message *', { exact: true });
		const error = page.getByText('Please enter a message before continuing.');
		await expect(textarea).toHaveAccessibleDescription('Tell us what you’re working on so we can help.');
		await expect(error).toBeHidden();

		await page.getByRole('button', { name: 'Validate' }).click();
		await expect(error).toBeVisible();
		await expect(textarea).toHaveAttribute('aria-invalid', 'true');
		await expect(textarea).toHaveAccessibleDescription(/Please enter a message before continuing\./);

		await page.getByRole('button', { name: 'Reset' }).click();
		await expect(error).toBeHidden();
		await expect(textarea).not.toHaveAttribute('aria-invalid');
	});
});
