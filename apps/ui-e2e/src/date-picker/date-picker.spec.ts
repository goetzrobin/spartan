import type { Page } from '@playwright/test';
import { checkA11y, expect, gotoStory, test } from '../support';

const modelIsEmpty = async (page: Page) => {
	await expect(page.locator('#date-trigger')).toHaveAttribute('data-placeholder');
};

test.describe('date picker', () => {
	test.describe('single - trigger', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'date-picker--default');
		});

		test('passes accessibility checks [ng-dp-12]', async ({ page }) => {
			await checkA11y(page, undefined, {
				rules: {
					'page-has-heading-one': { enabled: false },
					'landmark-one-main': { enabled: false },
				},
			});
		});
	});

	test.describe('single - input', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'date-picker--input');
		});

		test('renders the input [ng-dp-5]', async ({ page }) => {
			await expect(page.locator('#date-input')).not.toHaveCount(0);
			await modelIsEmpty(page);
		});
	});

	test.describe('multi - input', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'date-picker-multi--input');
		});

		test('renders the input [ng-dp-5]', async ({ page }) => {
			await expect(page.locator('#date-input')).not.toHaveCount(0);
			await modelIsEmpty(page);
		});
	});

	test.describe('range - input', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'date-range-picker--input');
		});

		test('renders the input [ng-dp-5]', async ({ page }) => {
			await expect(page.locator('#date-input')).not.toHaveCount(0);
			await modelIsEmpty(page);
		});
	});

	test.describe('month-year - trigger', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'month-year-picker--default');
		});

		test('opens the month-year calendar [ng-dp-4]', async ({ page }) => {
			await page.locator('#date').click();
			await expect(page.locator('hlm-month-year-calendar')).not.toHaveCount(0);
		});
	});

	test.describe('month-year - input', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'month-year-picker--input');
		});

		test('renders the input [ng-dp-5]', async ({ page }) => {
			await expect(page.locator('#date-input')).not.toHaveCount(0);
			await modelIsEmpty(page);
		});
	});
});
