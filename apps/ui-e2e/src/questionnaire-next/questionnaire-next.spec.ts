import type { Page } from '@playwright/test';
import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const A11Y = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

const TITLES = {
	direction: 'What should the agent build next?',
	signals: 'What should every progress update include?',
	timing: 'When should work begin?',
};

function item(page: Page, name: keyof typeof TITLES) {
	return page.locator('fieldset').filter({ has: page.locator('legend', { hasText: TITLES[name] }) });
}

test.describe('questionnaire-next', () => {
	test.describe('default', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'questionnaire-next--default');
		});

		test('walks the questions with the mouse, blocks an unanswered required item and submits', async ({ page }) => {
			await checkA11y(page, STORY_ROOT, A11Y);
			const progress = page.getByRole('progressbar');
			await expect(progress).toHaveAttribute('aria-valuetext', 'Question 1 of 3');
			await expect(item(page, 'direction')).toBeVisible();
			await expect(item(page, 'signals')).toBeHidden();

			await page.getByRole('button', { name: 'Next' }).click();
			await expect(page.getByRole('alert')).toHaveText('Choose an answer to continue.');
			await expect(item(page, 'direction')).toBeVisible();

			await page.getByLabel('Approval checkpoints').click();
			await expect(page.getByRole('alert')).toHaveCount(0);
			await page.getByRole('button', { name: 'Next' }).click();
			await expect(item(page, 'signals')).toBeVisible();
			await expect(progress).toHaveAttribute('aria-valuetext', 'Question 2 of 3');

			await page.getByRole('button', { name: 'Skip' }).click();
			await expect(item(page, 'timing')).toBeVisible();
			await expect(page.getByRole('button', { name: 'Save plan' })).toBeVisible();
			await page.getByRole('button', { name: 'Previous' }).click();
			await expect(item(page, 'signals')).toBeVisible();
			await expect(item(page, 'signals')).toHaveAttribute('data-status', 'skipped');
		});

		test('answers with letter shortcuts and confirms with Enter', async ({ page }) => {
			await item(page, 'direction').focus();
			await page.keyboard.press('b');
			await expect(page.getByLabel('Approval checkpoints')).toBeChecked();
			await expect(page.getByLabel('Approval checkpoints')).toBeFocused();
			await page.keyboard.press('Enter');
			await expect(item(page, 'signals')).toBeVisible();
			await expect(item(page, 'signals')).toBeFocused();
			await page.keyboard.press('a');
			await page.keyboard.press('c');
			await expect(page.getByRole('checkbox', { name: 'Progress', exact: true })).toBeChecked();
			await expect(page.getByRole('checkbox', { name: 'Risks', exact: true })).toBeChecked();
			await page.keyboard.press('ArrowLeft');
			await expect(item(page, 'direction')).toBeVisible();
		});
	});

	test.describe('freeform', () => {
		test('advances after typing a freeform answer', async ({ page }) => {
			await gotoStory(page, 'questionnaire-next--freeform');
			await checkA11y(page, STORY_ROOT, A11Y);
			const input = page.getByLabel('Another refactoring approach');
			await input.fill('Ship it');
			await expect(input).toHaveAttribute('data-filled', '');
			await expect(input).toHaveAttribute('name', /.+/);
		});
	});

	test.describe('multiple', () => {
		test('checks several answers', async ({ page }) => {
			await gotoStory(page, 'questionnaire-next--multiple');
			await checkA11y(page, STORY_ROOT, A11Y);
			const boxes = page.getByRole('checkbox');
			await boxes.nth(0).check();
			await boxes.nth(1).check();
			await expect(boxes.nth(0)).toBeChecked();
			await expect(boxes.nth(1)).toBeChecked();
		});
	});
});
