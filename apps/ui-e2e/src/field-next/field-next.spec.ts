import type { Page } from '@playwright/test';
import { STORY_ROOT, caretToEnd, checkA11y, expect, gotoStory, test } from '../support';

const A11Y_RULES = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

async function verifyA11y(page: Page): Promise<void> {
	await checkA11y(page, STORY_ROOT, A11Y_RULES);
}

function shownErrors(page: Page) {
	return page.locator('[data-slot="field-error"]:not([hidden])');
}

function submitted(page: Page) {
	return page.getByTestId('submitted');
}

test.describe('field-next', () => {
	test.describe('default', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--default');
		});

		test('should render field with label, input, and description [old-fld-14]', async ({ page }) => {
			await verifyA11y(page);
			await expect(page.locator('[hlmfield]')).not.toHaveCount(0);
			await expect(page.locator('[hlmfieldlabel]')).not.toHaveCount(0);
			await expect(page.locator('[hlminput]')).not.toHaveCount(0);
			await expect(page.locator('[hlmfielddescription]')).not.toHaveCount(0);

			await expect(page.getByLabel('Full name', { exact: true })).not.toHaveCount(0);
			await expect(page.getByLabel('Username', { exact: true })).not.toHaveCount(0);

			await expect(page.getByLabel('Full name', { exact: true })).toHaveAttribute('id', 'field-fullname');
			await expect(page.getByLabel('Username', { exact: true })).toHaveAttribute('id', 'field-username');

			await expect(page.getByText(/This\s+appears\s+on\s+invoices\s+and\s+emails\./).first()).toBeVisible();
			await expect(page.getByLabel('Full name', { exact: true })).toHaveAccessibleDescription(
				'This appears on invoices and emails.',
			);
		});

		test('should allow typing in inputs [old-fld-15]', async ({ page }) => {
			await page.getByLabel('Full name', { exact: true }).pressSequentially('John Doe');
			await expect(page.getByLabel('Full name', { exact: true })).toHaveValue('John Doe');

			await page.getByLabel('Username', { exact: true }).pressSequentially('john_doe_99');
			await expect(page.getByLabel('Username', { exact: true })).toHaveValue('john_doe_99');
			await expect(page.locator('[hlmfield]').nth(1)).toHaveAttribute('data-filled', '');
		});

		test('should support keyboard navigation [old-fld-16]', async ({ page }) => {
			await page.getByLabel('Full name', { exact: true }).focus();
			await expect(page.getByLabel('Full name', { exact: true })).toBeFocused();
			await expect(page.locator('[hlmfield]').first()).toHaveAttribute('data-focused', '');

			await page.keyboard.press('Tab');
			await expect(page.getByLabel('Username', { exact: true })).toBeFocused();
			await expect(page.locator('[hlmfield]').first()).not.toHaveAttribute('data-focused');
			await expect(page.locator('[hlmfield]').first()).toHaveAttribute('data-touched', '');
		});

		test('a click on the label focuses its input', async ({ page }) => {
			await page.locator('[hlmfieldlabel]', { hasText: 'Full name' }).click();
			await expect(page.getByLabel('Full name', { exact: true })).toBeFocused();
		});
	});

	test.describe('with input', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--with-input');
		});

		test('should render multiple fields with descriptions [old-fld-17]', async ({ page }) => {
			await verifyA11y(page);
			await expect(page.getByLabel('Username', { exact: true })).not.toHaveCount(0);
			await expect(page.getByLabel('Password', { exact: true })).not.toHaveCount(0);

			await expect(page.getByText(/Choose\s+a\s+unique\s+username\s+for\s+your\s+account\./).first()).toBeVisible();
			await expect(page.getByText(/Must\s+be\s+at\s+least\s+8\s+characters\s+long\./).first()).toBeVisible();
			await expect(page.getByLabel('Password', { exact: true })).toHaveAccessibleDescription(
				'Must be at least 8 characters long.',
			);
		});

		test('should allow input in password field [old-fld-18]', async ({ page }) => {
			await page.getByLabel('Password', { exact: true }).pressSequentially('secretpassword123');
			await expect(page.getByLabel('Password', { exact: true })).toHaveValue('secretpassword123');
			await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'password');
		});
	});

	test.describe('with checkbox', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--with-checkbox');
		});

		test('should render fieldset with legend and checkboxes [old-fld-19]', async ({ page }) => {
			await verifyA11y(page);
			await expect(page.locator('[hlmfieldset]')).not.toHaveCount(0);
			await expect(
				page.locator('[hlmfieldlegend]').filter({ hasText: /Show these items on the desktop/ }),
			).not.toHaveCount(0);
			await expect(
				page.locator('[hlmfielddescription]').filter({ hasText: /Select the items you want to show on the desktop\./ }),
			).not.toHaveCount(0);
			await expect(page.getByRole('group', { name: 'Show these items on the desktop' })).toHaveCount(1);

			await expect(page.getByLabel('Hard disks', { exact: true })).not.toHaveCount(0);
			await expect(page.getByLabel('External disks', { exact: true })).not.toHaveCount(0);
			await expect(page.getByLabel('CDs, DVDs, and IPods', { exact: true })).not.toHaveCount(0);
			await expect(page.getByLabel('Connected servers', { exact: true })).not.toHaveCount(0);
		});

		test('should allow checking and unchecking checkboxes [old-fld-20]', async ({ page }) => {
			await page.getByLabel('Hard disks', { exact: true }).click();
			await expect(page.getByLabel('Hard disks', { exact: true })).toHaveAttribute('aria-checked', 'true');

			await page.getByLabel('Hard disks', { exact: true }).click();
			await expect(page.getByLabel('Hard disks', { exact: true })).toHaveAttribute('aria-checked', 'false');
		});

		test('a click on the label toggles its checkbox', async ({ page }) => {
			await page.locator('[hlmfieldlabel]', { hasText: 'External disks' }).click();
			await expect(page.getByLabel('External disks', { exact: true })).toHaveAttribute('aria-checked', 'true');
		});

		test('should render checkbox with field content [old-fld-21]', async ({ page }) => {
			await expect(page.locator('[hlmfieldcontent]')).not.toHaveCount(0);
			await expect(page.getByText(/Sync\s+Desktop\s+&\s+Documents\s+folders/).first()).toBeVisible();
			await expect(
				page
					.getByText(/Your\s+Desktop\s+&\s+Documents\s+folders\s+are\s+being\s+synced\s+with\s+iCloud\s+Drive/)
					.first(),
			).toBeVisible();
			await expect(page.getByLabel('Sync Desktop & Documents folders', { exact: true })).toHaveAttribute(
				'aria-checked',
				'true',
			);
		});

		test('should have separator between field groups [old-fld-22]', async ({ page }) => {
			await expect(page.locator('hlm-field-separator')).not.toHaveCount(0);
			await expect(page.locator('hlm-field-separator [data-slot="separator"]')).toHaveCount(1);
		});
	});

	test.describe('with switch', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--with-switch');
		});

		test('should render field with switch in horizontal orientation [old-fld-23]', async ({ page }) => {
			await verifyA11y(page);
			await expect(page.getByLabel('Multi-factor authentication', { exact: true })).not.toHaveCount(0);
			await expect(page.getByRole('switch', { name: /multi-factor authentication/i })).not.toHaveCount(0);
			await expect(page.locator('[hlmfield]')).toHaveAttribute('data-orientation', 'horizontal');

			await expect(page.getByText(/Enable\s+multi-factor\s+authentication/).first()).toBeVisible();
			await expect(page.getByText(/If\s+you\s+do\s+not\s+have\s+a\s+two-factor\s+device/).first()).toBeVisible();
		});

		test('should toggle switch [old-fld-24]', async ({ page }) => {
			await expect(page.getByRole('switch', { name: /multi-factor authentication/i })).toHaveAttribute(
				'aria-checked',
				'false',
			);
			await page.getByRole('switch', { name: /multi-factor authentication/i }).click();
			await expect(page.getByRole('switch', { name: /multi-factor authentication/i })).toHaveAttribute(
				'aria-checked',
				'true',
			);
		});
	});

	test.describe('with radio', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--with-radio');
		});

		test('should render fieldset with radio group [old-fld-25]', async ({ page }) => {
			await verifyA11y(page);
			await expect(page.locator('[hlmfieldset]')).not.toHaveCount(0);
			await expect(page.locator('[hlmfieldlegend]').filter({ hasText: /Subscription Plan/ })).not.toHaveCount(0);
			await expect(
				page.getByText(/Yearly\s+and\s+lifetime\s+plans\s+offer\s+significant\s+savings/).first(),
			).toBeVisible();

			await expect(page.getByLabel(/Monthly/i)).not.toHaveCount(0);
			await expect(page.getByLabel(/Yearly/i)).not.toHaveCount(0);
			await expect(page.getByLabel(/Lifetime/i)).not.toHaveCount(0);
			await expect(page.getByRole('radio', { name: /Monthly/ })).toHaveAttribute('aria-checked', 'true');

			await page.locator('[hlmfieldlabel]', { hasText: 'Yearly' }).click();
			await expect(page.getByRole('radio', { name: /Yearly/ })).toHaveAttribute('aria-checked', 'true');
			await expect(page.getByRole('radio', { name: /Monthly/ })).toHaveAttribute('aria-checked', 'false');
		});
	});

	test.describe('with textarea', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--with-textarea');
		});

		test('should render field with textarea [old-fld-27]', async ({ page }) => {
			await verifyA11y(page);
			await expect(page.getByLabel('Comments', { exact: true })).not.toHaveCount(0);
			await expect(page.getByLabel('Comments', { exact: true })).toHaveAttribute('id', 'field-comments');
			await expect(page.getByText(/Please\s+provide\s+any\s+additional\s+information\./).first()).toBeVisible();
		});

		test('should allow typing in textarea [old-fld-13]', async ({ page }) => {
			const testText = 'This is a test comment with multiple lines.\nSecond line here.';
			const comments = page.getByLabel('Comments', { exact: true });
			await comments.click();
			await caretToEnd(comments);
			await comments.pressSequentially(testText);
			await expect(comments).toHaveValue(/This is a test comment/);
			await expect(comments).toHaveValue(/\nSecond line here\.$/);
		});
	});

	test.describe('with error', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--with-error');
		});

		test('should render fields with error states [old-fld-28]', async ({ page }) => {
			await checkA11y(page, STORY_ROOT, {
				rules: {
					'page-has-heading-one': { enabled: false },
					'landmark-one-main': { enabled: false },
					'color-contrast': { enabled: false },
				},
			});
			await expect(shownErrors(page)).toHaveCount(0);

			await page.locator('button#validate').click();

			await expect(page.getByText(/Email\s+must\s+be\s+entered\./).first()).toBeVisible();
			await expect(page.getByText(/Username\s+must\s+be\s+entered\./).first()).toBeVisible();

			await expect(page.getByLabel('Email', { exact: true })).toHaveAttribute('aria-invalid', 'true');
			await expect(page.getByLabel('Username', { exact: true })).toHaveAttribute('aria-invalid', 'true');

			await expect(shownErrors(page)).toHaveCount(2);
			await expect(page.getByLabel('Email', { exact: true })).toHaveAccessibleDescription('Email must be entered.');

			await checkA11y(page, STORY_ROOT, {
				rules: {
					'page-has-heading-one': { enabled: false },
					'landmark-one-main': { enabled: false },
					'color-contrast': { enabled: false },
				},
			});
		});

		test('should have data-invalid attribute on field wrapper [old-fld-29]', async ({ page }) => {
			await expect(page.locator('[hlmfield][data-invalid]')).toHaveCount(0);

			await page.locator('button#validate').click();

			await expect(page.locator('[hlmfield][data-invalid]')).toHaveCount(2);
			await expect(page.locator('[hlmfield][data-invalid]').first()).toHaveAttribute('data-invalid', '');
		});

		test('the errors follow the value once the controls are touched', async ({ page }) => {
			const email = page.getByLabel('Email', { exact: true });
			const emailField = page.locator('[hlmfield]').first();
			await email.click();
			await page.keyboard.press('Tab');
			await expect(page.getByText('Email must be entered.')).toBeVisible();
			await expect(page.getByText('Username must be entered.')).toBeHidden();

			await page.keyboard.press('Shift+Tab');
			await expect(page.getByText('Username must be entered.')).toBeVisible();
			await email.pressSequentially('nope');
			await expect(page.getByText('Enter a valid email address.')).toBeVisible();
			await expect(page.getByText('Email must be entered.')).toBeHidden();

			await email.pressSequentially('@example.com');
			await expect(email).not.toHaveAttribute('aria-invalid');
			await expect(emailField).toHaveAttribute('data-valid', '');
			await expect(shownErrors(page)).toHaveCount(1);
			await expect(emailField.locator('[data-slot="field-error"]:not([hidden])')).toHaveCount(0);
		});
	});

	test.describe('field group', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--field-group');
		});

		test('should handle disabled checkbox in first group [old-fld-30]', async ({ page }) => {
			await verifyA11y(page);
			const checkbox = page.locator('[hlmfield]').first().getByRole('checkbox');
			await expect(checkbox).toBeDisabled();
			await expect(checkbox).toHaveAttribute('aria-checked', 'true');
			await checkbox.click({ force: true });
			await expect(checkbox).toHaveAttribute('aria-checked', 'true');
		});
	});

	test.describe('horizontal orientation', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--horizontal-orientation');
		});

		test('should render fields with horizontal layout [old-fld-31]', async ({ page }) => {
			await verifyA11y(page);
			await expect(page.locator('[hlmfield][orientation="horizontal"]')).toHaveCount(3);
			await expect(page.locator('[hlmfield][data-orientation="horizontal"]')).toHaveCount(3);

			await expect(page.getByRole('switch', { name: /Enable notifications/i })).not.toHaveCount(0);

			await expect(page.getByLabel(/Receive marketing emails/i)).not.toHaveCount(0);
			await expect(page.getByLabel(/Product updates/i)).not.toHaveCount(0);
		});

		test('should allow interaction with horizontal fields [old-fld-32]', async ({ page }) => {
			await page.getByRole('switch', { name: /Enable notifications/i }).click();
			await expect(page.getByRole('switch', { name: /Enable notifications/i })).toHaveAttribute('aria-checked', 'true');

			await page.getByLabel(/Receive marketing emails/i).click();
			await expect(page.getByLabel(/Receive marketing emails/i)).toHaveAttribute('aria-checked', 'true');
		});
	});

	test.describe('with field content', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--with-field-content');
		});

		test('should render field content with label and description [old-fld-33]', async ({ page }) => {
			await verifyA11y(page);
			await expect(page.locator('[hlmfieldcontent]')).toHaveCount(2);

			await expect(page.getByText(/Security\s+Updates/).first()).toBeVisible();
			await expect(page.getByText(/Receive\s+emails\s+about\s+your\s+account\s+security/).first()).toBeVisible();

			await expect(page.getByText(/Two-Factor\s+Authentication/).first()).toBeVisible();
			await expect(
				page.getByText(/Add\s+an\s+extra\s+layer\s+of\s+security\s+to\s+your\s+account/).first(),
			).toBeVisible();
		});

		test('should have checkbox checked by default [old-fld-34]', async ({ page }) => {
			await expect(page.getByLabel('Security Updates', { exact: true })).toHaveAttribute('aria-checked', 'true');
			await expect(page.getByRole('switch', { name: 'Two-Factor Authentication' })).toHaveAttribute(
				'aria-checked',
				'false',
			);
		});
	});

	test.describe('with field title', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--with-field-title');
		});

		test('should render field title above fieldset [old-fld-35]', async ({ page }) => {
			await verifyA11y(page);
			await expect(page.locator('[hlmfieldtitle]')).not.toHaveCount(0);
			await expect(page.locator('[hlmfieldtitle]').filter({ hasText: /Account Settings/ })).not.toHaveCount(0);

			await expect(
				page.getByText(/Manage\s+your\s+account\s+preferences\s+and\s+security\s+settings/).first(),
			).toBeVisible();

			await expect(page.getByLabel('Username', { exact: true })).not.toHaveCount(0);
			await expect(page.getByLabel('Email', { exact: true })).not.toHaveCount(0);
		});

		test('should allow input in fields under title [old-fld-36]', async ({ page }) => {
			await page.getByLabel('Username', { exact: true }).pressSequentially('johndoe');
			await page.getByLabel('Email', { exact: true }).pressSequentially('john@example.com');

			await expect(page.getByLabel('Username', { exact: true })).toHaveValue('johndoe');
			await expect(page.getByLabel('Email', { exact: true })).toHaveValue('john@example.com');
		});
	});

	test.describe('complex form', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--complex-form');
		});

		test('names each fieldset by its legend and every control by its label', async ({ page }) => {
			await verifyA11y(page);
			await expect(page.getByRole('group', { name: 'Payment Method' })).toHaveCount(1);
			await expect(page.getByRole('group', { name: 'Billing Address' })).toHaveCount(1);
			await expect(page.getByLabel('Card number', { exact: true })).toHaveAccessibleDescription(
				'Enter your 16-digit card number without spaces or dashes.',
			);
			await expect(page.getByLabel('Same as shipping address.', { exact: true })).toHaveAttribute(
				'aria-checked',
				'true',
			);
			await page.getByLabel('Comments', { exact: true }).pressSequentially('Leave it at the door.');
			await expect(page.getByLabel('Comments', { exact: true })).toHaveValue('Leave it at the door.');
		});
	});

	test.describe('native validation', () => {
		test('blocks the submit, focuses the first invalid field and shows its errors', async ({ page }) => {
			await gotoStory(page, 'field-next--native-validation');
			await verifyA11y(page);
			const email = page.getByLabel('Email', { exact: true });
			const username = page.getByLabel('Username', { exact: true });
			await expect(shownErrors(page)).toHaveCount(0);

			await page.getByRole('button', { name: 'Submit' }).click();

			await expect(email).toBeFocused();
			await expect(page.getByText('Email must be entered.')).toBeVisible();
			await expect(page.getByText('Username must be entered.')).toBeVisible();
			await expect(shownErrors(page)).toHaveCount(2);
			await expect(email).toHaveAttribute('aria-invalid', 'true');
			await expect(username).toHaveAttribute('aria-invalid', 'true');
			await expect(page.locator('[hlmfield][data-invalid]')).toHaveCount(2);
			await expect(email).toHaveAccessibleDescription(/Email must be entered\./);
			await expect(submitted(page)).toHaveText('null');
			await verifyA11y(page);
		});

		test('re-validates on change after a submit and submits the values once valid', async ({ page }) => {
			await gotoStory(page, 'field-next--native-validation');
			const email = page.getByLabel('Email', { exact: true });
			const username = page.getByLabel('Username', { exact: true });
			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(email).toBeFocused();

			await email.pressSequentially('nope');
			await expect(page.getByText('Enter a valid email address.')).toBeVisible();
			await expect(page.getByText('Email must be entered.')).toBeHidden();
			await email.pressSequentially('@example.com');
			await expect(email).not.toHaveAttribute('aria-invalid');

			await username.pressSequentially('ab');
			await expect(page.getByText('Username must be at least 3 characters.')).toBeVisible();
			await username.pressSequentially('c');
			await expect(shownErrors(page)).toHaveCount(0);

			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(submitted(page)).toContainText('"email": "nope@example.com"');
			await expect(submitted(page)).toContainText('"username": "abc"');
		});

		test('focuses the first invalid field in document order', async ({ page }) => {
			await gotoStory(page, 'field-next--native-validation');
			await page.getByLabel('Email', { exact: true }).pressSequentially('ada@example.com');
			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(page.getByLabel('Username', { exact: true })).toBeFocused();
			await expect(shownErrors(page)).toHaveCount(1);
			await expect(page.getByText('Username must be entered.')).toBeVisible();
		});

		test('shows nothing on blur before a submit in the default mode', async ({ page }) => {
			await gotoStory(page, 'field-next--native-validation');
			await page.getByLabel('Username', { exact: true }).pressSequentially('ab');
			await page.keyboard.press('Tab');
			await expect(page.locator('[hlmfield]').nth(1)).toHaveAttribute('data-touched', '');
			await expect(shownErrors(page)).toHaveCount(0);
			await expect(page.locator('[hlmfield][data-invalid]')).toHaveCount(0);
		});

		test('validates each field when it loses focus with validationMode onBlur', async ({ page }) => {
			await gotoStory(page, 'field-next--native-validation', { args: 'validationMode:onBlur' });
			const username = page.getByLabel('Username', { exact: true });
			await username.pressSequentially('ab');
			await expect(shownErrors(page)).toHaveCount(0);

			await page.keyboard.press('Tab');
			await expect(page.getByText('Username must be at least 3 characters.')).toBeVisible();
			await expect(username).toHaveAttribute('aria-invalid', 'true');
			await expect(page.getByLabel('Email', { exact: true })).not.toHaveAttribute('aria-invalid');
		});

		test('validates on every change with validationMode onChange', async ({ page }) => {
			await gotoStory(page, 'field-next--native-validation', { args: 'validationMode:onChange' });
			const email = page.getByLabel('Email', { exact: true });
			await email.pressSequentially('a');
			await expect(page.getByText('Enter a valid email address.')).toBeVisible();
			await expect(email).toBeFocused();
			await email.pressSequentially('@b.co');
			await expect(shownErrors(page)).toHaveCount(0);
		});

		test('a reset clears the errors', async ({ page }) => {
			await gotoStory(page, 'field-next--native-validation');
			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(shownErrors(page)).toHaveCount(2);

			await page.getByRole('button', { name: 'Reset' }).click();
			await expect(shownErrors(page)).toHaveCount(0);
			await expect(page.getByLabel('Email', { exact: true })).not.toHaveAttribute('aria-invalid');
		});
	});

	test.describe('reactive form', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--reactive-form');
		});

		test('shows the errors after a submit, not on blur', async ({ page }) => {
			await verifyA11y(page);
			const email = page.getByLabel('Email', { exact: true });
			await email.click();
			await page.keyboard.press('Tab');
			await expect(page.locator('[hlmfield]').first()).toHaveAttribute('data-touched', '');
			await expect(shownErrors(page)).toHaveCount(0);
			await expect(email).not.toHaveAttribute('aria-invalid');

			await page.getByRole('button', { name: 'Submit' }).click();

			await expect(page.getByText('Email must be entered.')).toBeVisible();
			await expect(page.getByText('You must accept the terms.')).toBeVisible();
			await expect(email).toHaveAttribute('aria-invalid', 'true');
			await expect(page.locator('[hlmfield][data-invalid]')).toHaveCount(2);
			await expect(submitted(page)).toHaveText('null');
			await checkA11y(page, STORY_ROOT, {
				rules: { ...A11Y_RULES.rules, 'color-contrast': { enabled: false } },
			});
		});

		test('clears the errors as the values become valid and submits', async ({ page }) => {
			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(shownErrors(page)).toHaveCount(2);

			await page.getByLabel('Email', { exact: true }).pressSequentially('ada@example.com');
			await page.getByLabel('I accept the terms.', { exact: true }).click();
			await expect(shownErrors(page)).toHaveCount(0);
			await expect(page.locator('[hlmfield][data-invalid]')).toHaveCount(0);

			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(submitted(page)).toContainText('"email": "ada@example.com"');
			await expect(submitted(page)).toContainText('"terms": true');
		});
	});

	test.describe('template-driven form', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--template-driven-form');
		});

		test('shows the error after a submit and follows the value afterwards', async ({ page }) => {
			await verifyA11y(page);
			const name = page.getByLabel('Name', { exact: true });
			await expect(shownErrors(page)).toHaveCount(0);

			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(page.getByText('Name must be entered.')).toBeVisible();
			await expect(name).toHaveAttribute('aria-invalid', 'true');

			await name.pressSequentially('Ad');
			await expect(page.getByText('Name must be at least 3 characters.')).toBeVisible();
			await expect(page.getByText('Name must be entered.')).toBeHidden();

			await name.pressSequentially('a');
			await expect(shownErrors(page)).toHaveCount(0);
			await expect(name).not.toHaveAttribute('aria-invalid');

			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(submitted(page)).toContainText('"name": "Ada"');
		});
	});

	test.describe('signal form', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--signal-form');
		});

		test('shows the schema messages after a submit', async ({ page }) => {
			await verifyA11y(page);
			const email = page.getByLabel('Email', { exact: true });
			await email.click();
			await page.keyboard.press('Tab');
			await expect(shownErrors(page)).toHaveCount(0);

			await page.getByRole('button', { name: 'Submit' }).click();

			await expect(page.getByText('Email must be entered.')).toBeVisible();
			await expect(page.getByText('Username must be entered.')).toBeVisible();
			await expect(email).toHaveAttribute('aria-invalid', 'true');
			await expect(page.locator('[hlmfield][data-invalid]')).toHaveCount(2);
			await expect(submitted(page)).toHaveText('null');
		});

		test('replaces the message as the value changes and submits the model once valid', async ({ page }) => {
			await page.getByRole('button', { name: 'Submit' }).click();
			const username = page.getByLabel('Username', { exact: true });
			await username.pressSequentially('ab');
			await expect(page.getByText('Username must be at least 3 characters.')).toBeVisible();
			await username.pressSequentially('c');
			await page.getByLabel('Email', { exact: true }).pressSequentially('ada@example.com');
			await expect(shownErrors(page)).toHaveCount(0);

			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(submitted(page)).toContainText('"email": "ada@example.com"');
			await expect(submitted(page)).toContainText('"username": "abc"');
		});
	});

	test.describe('disabled fieldset', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'field-next--disabled-fieldset');
		});

		test('disables every control and marks every field until it is enabled', async ({ page }) => {
			await verifyA11y(page);
			const fieldset = page.getByRole('group', { name: 'Shipping address' });
			const street = page.getByLabel('Street', { exact: true });
			const gift = page.getByRole('checkbox', { name: 'This is a gift' });
			const express = page.getByRole('switch', { name: 'Express delivery' });

			await expect(fieldset).toHaveAttribute('data-disabled', '');
			await expect(street).toBeDisabled();
			await expect(gift).toBeDisabled();
			await expect(express).toBeDisabled();
			await expect(page.locator('[hlmfield]')).toHaveCount(3);
			for (const field of await page.locator('[hlmfield]').all()) {
				await expect(field).toHaveAttribute('data-disabled', '');
			}
			await gift.click({ force: true });
			await expect(gift).toHaveAttribute('aria-checked', 'false');

			await page.getByRole('button', { name: 'Enable the fieldset' }).click();

			await expect(fieldset).not.toHaveAttribute('data-disabled');
			await expect(street).toBeEnabled();
			await expect(gift).toBeEnabled();
			await expect(express).toBeEnabled();
			await expect(page.locator('[hlmfield][data-disabled]')).toHaveCount(0);
			await street.pressSequentially('1 Main Street');
			await expect(street).toHaveValue('1 Main Street');
			await gift.click();
			await expect(gift).toHaveAttribute('aria-checked', 'true');

			await page.getByRole('button', { name: 'Disable the fieldset' }).click();
			await expect(street).toBeDisabled();
			await expect(page.locator('[hlmfield][data-disabled]')).toHaveCount(3);
		});
	});
});
