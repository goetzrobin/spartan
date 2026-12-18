import type { Locator, Page } from '@playwright/test';
import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const A11Y = { rules: { 'page-has-heading-one': { enabled: false }, 'landmark-one-main': { enabled: false } } };

const nav = (page: Page): Locator => page.getByRole('navigation', { name: 'pagination' });
const pageButton = (page: Page, name: string): Locator => nav(page).getByRole('button', { name, exact: true });
const control = (page: Page, name: string): Locator => nav(page).getByRole('button', { name });

test.describe('pagination-next', () => {
	test('a click makes a page current and outlines it; Previous is disabled and skipped by Tab on the first page [ngpag-3, ngpag-21, ngpag-29, ng-pag-1]', async ({
		page,
	}) => {
		await gotoStory(page, 'pagination-next--default');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expect(nav(page)).toHaveAttribute('data-page', '2');
		await expect(pageButton(page, '2')).toHaveAttribute('aria-current', 'page');
		const idleBorder = await pageButton(page, '1').evaluate((element) => getComputedStyle(element).borderColor);

		await pageButton(page, '3').click();
		await expect(pageButton(page, '3')).toHaveAttribute('aria-current', 'page');
		await expect(pageButton(page, '3')).toHaveAttribute('data-active', 'true');
		await expect(pageButton(page, '2')).not.toHaveAttribute('aria-current');
		await page.mouse.move(0, 0);
		await expect(pageButton(page, '3')).not.toHaveCSS('border-color', idleBorder);

		await control(page, 'Go to previous page').click();
		await control(page, 'Go to previous page').click();
		await expect(nav(page)).toHaveAttribute('data-page', '1');
		await expect(control(page, 'Go to previous page')).toBeDisabled();
		await expect(control(page, 'Go to previous page')).toHaveCSS('opacity', '0.5');
		await checkA11y(page, STORY_ROOT, A11Y);

		await pageButton(page, '1').focus();
		await page.keyboard.press('Shift+Tab');
		await expect(control(page, 'Go to previous page')).not.toBeFocused();
		await expect(nav(page).locator(':focus')).toHaveCount(0);
	});

	test('Enter and Space on a focused control move exactly one page, also when the key is held [ngpag-22, ngpag-23, ngpag-24, ng-pag-11, ng-pag-39]', async ({
		page,
	}) => {
		await gotoStory(page, 'pagination-next--default');
		const next = control(page, 'Go to next page');
		await next.focus();

		await page.keyboard.press('Enter');
		await expect(nav(page)).toHaveAttribute('data-page', '3');
		await page.keyboard.press('Space');
		await expect(nav(page)).toHaveAttribute('data-page', '4');

		await page.keyboard.down('Enter');
		await page.keyboard.down('Enter');
		await page.keyboard.down('Enter');
		await page.keyboard.up('Enter');
		await expect(nav(page)).toHaveAttribute('data-page', '5');

		await page.keyboard.press('ArrowRight');
		await expect(nav(page)).toHaveAttribute('data-page', '5');
		await expect(next).toBeFocused();
	});

	test('First and Last jump to the ends and disable their side; focus stays on the current page [ngpag-5, ngpag-25, ngpag-26, ngpag-30, ng-pag-31, ng-pag-36]', async ({
		page,
	}) => {
		await gotoStory(page, 'pagination-next--first-and-last');
		const readout = page.getByTestId('page');
		await expect(control(page, 'Go to first page')).toBeDisabled();

		await control(page, 'Go to last page').focus();
		await page.keyboard.press('Enter');
		await expect(readout).toHaveText('Page 5 of 5');
		await expect(control(page, 'Go to last page')).toBeDisabled();
		await expect(control(page, 'Go to next page')).toBeDisabled();
		await expect(pageButton(page, '5')).toBeFocused();

		await control(page, 'Go to first page').click();
		await expect(readout).toHaveText('Page 1 of 5');
		await expect(control(page, 'Go to previous page')).toBeDisabled();
		await checkA11y(page, STORY_ROOT, A11Y);
	});

	test('a disabled pagination takes no click and no focus [ngpag-34, ngpag-35, ngpag-36]', async ({ page }) => {
		await gotoStory(page, 'pagination-next--disabled');
		await expect(nav(page)).toHaveAttribute('data-disabled', '');
		for (const name of ['Go to previous page', 'Go to next page']) await expect(control(page, name)).toBeDisabled();
		await expect(pageButton(page, '3')).toBeDisabled();

		for (const name of ['1', '2']) await expect(pageButton(page, name)).toHaveAttribute('tabindex', '-1');
		await pageButton(page, '3').click({ force: true });
		await expect(nav(page)).toHaveAttribute('data-page', '2');
		await expect(pageButton(page, '2')).toHaveAttribute('aria-current', 'page');
	});

	test('the numbered pagination moves its window, keeps focus at the end and corrects the page for a new page size [ng-pag-2, ng-pag-22]', async ({
		page,
	}) => {
		await gotoStory(page, 'pagination-next--numbered');
		const readout = page.getByTestId('page');
		await pageButton(page, '5').click();
		await expect(readout).toHaveText('Page 5, 10 per page');
		await expect(nav(page).getByText('More pages')).toHaveCount(2);

		await pageButton(page, '10').click();
		await expect(readout).toHaveText('Page 10, 10 per page');
		await control(page, 'Go to previous page').focus();
		await page.keyboard.press('Enter');
		await expect(readout).toHaveText('Page 9, 10 per page');
		await expect(control(page, 'Go to next page')).toBeEnabled();
		await control(page, 'Go to next page').focus();
		await page.keyboard.press('Enter');
		await expect(readout).toHaveText('Page 10, 10 per page');
		await expect(control(page, 'Go to next page')).toBeDisabled();
		await expect(pageButton(page, '10')).toBeFocused();

		await page.getByRole('combobox', { name: 'Items per page' }).click();
		await page.getByRole('option', { name: '50' }).click();
		await expect(readout).toHaveText('Page 2, 50 per page');
		await expect(pageButton(page, '2')).toHaveAttribute('aria-current', 'page');
	});

	test('the query params variant navigates with links and follows the URL [ng-pag-17, ng-pag-24]', async ({ page }) => {
		await gotoStory(page, 'pagination-next--query-params');
		const readout = page.getByTestId('page');
		await nav(page).getByRole('link', { name: '3', exact: true }).click();
		await expect(page).toHaveURL(/[?&]page=3/);
		await expect(readout).toHaveText('Page 3');

		await nav(page).getByRole('link', { name: 'Go to next page' }).click();
		await expect(page).toHaveURL(/[?&]page=4/);
		await nav(page).getByRole('link', { name: 'Go to next page' }).click();
		await expect(readout).toHaveText('Page 5');
		await expect(nav(page).getByLabel('Go to next page')).not.toHaveAttribute('href');
		await expect(nav(page).getByLabel('Go to next page')).toHaveAttribute('aria-disabled', 'true');
	});

	test('the pagination is a form control: the value follows the page and a disabled control blocks it [ngpag-11, ngpag-12]', async ({
		page,
	}) => {
		await gotoStory(page, 'pagination-next--form');
		const readout = page.getByTestId('page');
		await pageButton(page, '3').click();
		await expect(readout).toHaveText('Form value: 3');

		await page.getByRole('button', { name: 'Disable' }).click();
		await expect(nav(page)).toHaveAttribute('data-disabled', '');
		await pageButton(page, '1').click({ force: true });
		await expect(readout).toHaveText('Form value: 3');
	});
});
