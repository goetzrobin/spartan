import type { Page } from '@playwright/test';
import { expect, gotoStory, test } from '../support';

const dayCell = (page: Page, day: string) =>
	page.locator('[brnCalendarCellButton]:not([data-outside])').filter({ hasText: new RegExp(`^\\s*${day}\\s*$`) });

test.describe('calendar', () => {
	test.describe('default', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'calendar--default');
		});

		test('should select the date [ngdp-42, ngdp-43, ngdp-66]', async ({ page }) => {
			const dateButton = dayCell(page, '1');
			await expect(dateButton.first()).toHaveAttribute('aria-selected', 'true');
			await expect(dateButton.first()).toHaveAttribute('data-selected-single', 'true');
		});

		test('should select a date when clicked [ngdp-5, ngdp-41]', async ({ page }) => {
			const dateButton = dayCell(page, '5');

			await dateButton.click();
			await expect(dateButton.first()).toHaveAttribute('aria-selected', 'true');
		});

		test('should select the date when the enter key is pressed [ng-dp-32]', async ({ page }) => {
			const dateButton = dayCell(page, '5');

			await dateButton.focus();
			await dateButton.press('Enter');
			await expect(dateButton.first()).toHaveAttribute('aria-selected', 'true');
		});

		test('should allow keyboard navigation on arrow right [ngdp-47]', async ({ page }) => {
			const dateButton = dayCell(page, '1');

			await dateButton.focus();
			await dateButton.dispatchEvent('keydown', { key: 'ArrowRight' });
			await expect(dayCell(page, '2')).toBeFocused();
		});

		test('should allow keyboard navigation on arrow left [ngdp-48, ngdp-56]', async ({ page }) => {
			const dateButton = dayCell(page, '1');

			await dateButton.focus();
			await dateButton.dispatchEvent('keydown', { key: 'ArrowLeft' });
			await expect(dayCell(page, '31')).toBeFocused();
		});

		test('should allow keyboard navigation on arrow up [ngdp-51]', async ({ page }) => {
			const dateButton = dayCell(page, '1');

			await dateButton.focus();
			await dateButton.dispatchEvent('keydown', { key: 'ArrowUp' });
			await expect(dayCell(page, '25')).toBeFocused();
		});

		test('should allow keyboard navigation on arrow down [ngdp-50]', async ({ page }) => {
			const dateButton = dayCell(page, '1');

			await dateButton.focus();
			await dateButton.dispatchEvent('keydown', { key: 'ArrowDown' });
			await expect(dayCell(page, '8')).toBeFocused();
		});

		test('should allow keyboard navigation on home and end [ngdp-52, ngdp-53]', async ({ page }) => {
			const dateButton = dayCell(page, '1');

			await dateButton.focus();
			await dateButton.dispatchEvent('keydown', { key: 'End' });
			await expect(dayCell(page, '30')).toBeFocused();

			await dateButton.focus();
			await dateButton.dispatchEvent('keydown', { key: 'Home' });
			await expect(dayCell(page, '1')).toBeFocused();
		});
	});
});
