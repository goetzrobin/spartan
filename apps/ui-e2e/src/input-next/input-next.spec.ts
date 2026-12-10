import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const A11Y_RULES = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

test.describe('input-next', () => {
	test('default: is a named text box that takes typing', async ({ page }) => {
		await gotoStory(page, 'input-next--default');
		await checkA11y(page, STORY_ROOT, A11Y_RULES);
		const input = page.getByRole('textbox', { name: 'Email' });
		await expect(input).toHaveAttribute('data-slot', 'input');
		await expect(input).toHaveAttribute('type', 'email');
		await expect(input).not.toHaveAttribute('data-filled');

		await input.pressSequentially('ada@example.com');
		await expect(input).toHaveValue('ada@example.com');
		await expect(input).toHaveAttribute('data-filled', '');
		await expect(input).toHaveAttribute('data-focused', '');
		await expect(input).toHaveAttribute('data-dirty', '');

		await page.keyboard.press('Tab');
		await expect(input).not.toHaveAttribute('data-focused');
		await expect(input).toHaveAttribute('data-touched', '');
	});

	test('file: the label names the file input', async ({ page }) => {
		await gotoStory(page, 'input-next--file');
		await checkA11y(page, STORY_ROOT, A11Y_RULES);
		await expect(page.getByLabel('Picture', { exact: true })).toHaveAttribute('type', 'file');
		await expect(page.getByLabel('Picture', { exact: true })).toHaveAttribute('id', 'picture');
	});

	test('disabled: the input is disabled and marked so', async ({ page }) => {
		await gotoStory(page, 'input-next--disabled');
		const input = page.getByRole('textbox', { name: 'Email' });
		await expect(input).toBeDisabled();
		await expect(input).toHaveAttribute('data-disabled', '');
	});

	test('required: an ngModel input reports itself invalid only once touched', async ({ page }) => {
		await gotoStory(page, 'input-next--required');
		const input = page.getByRole('textbox', { name: 'Email *' });
		await expect(input).not.toHaveAttribute('aria-invalid');

		await input.click();
		await page.keyboard.press('Tab');
		await expect(input).toHaveAttribute('data-touched', '');
		await expect(input).toHaveAttribute('aria-invalid', 'true');
		await expect(input).toHaveAttribute('data-invalid', '');

		await input.pressSequentially('ada@example.com');
		await expect(input).not.toHaveAttribute('aria-invalid');
		await expect(input).toHaveAttribute('data-valid', '');
	});

	test('error: an explicit aria-invalid is kept', async ({ page }) => {
		await gotoStory(page, 'input-next--error');
		await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true');
	});

	test('with hint and error: the error shows after the field was left and Reset hides it', async ({ page }) => {
		await gotoStory(page, 'input-next--with-hint-and-error');
		await checkA11y(page, STORY_ROOT, A11Y_RULES);
		const input = page.getByLabel('Email *', { exact: true });
		const error = page.getByText('Enter a valid email address to continue.');
		await expect(input).toHaveAccessibleDescription('We’ll use this email for notifications.');
		await expect(error).toBeHidden();

		await page.getByRole('button', { name: 'Validate' }).click();
		await expect(error).toBeVisible();
		await expect(input).toHaveAttribute('aria-invalid', 'true');
		await expect(input).toHaveAccessibleDescription(/Enter a valid email address to continue\./);

		await page.getByRole('button', { name: 'Reset' }).click();
		await expect(error).toBeHidden();
		await expect(input).not.toHaveAttribute('aria-invalid');
	});
});
