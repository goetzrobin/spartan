import type { Page } from '@playwright/test';
import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const A11Y = { rules: { 'page-has-heading-one': { enabled: false }, 'landmark-one-main': { enabled: false } } };

function item(page: Page, value: string) {
	return page.locator(`[data-slot="command-item"][data-value="${value}"]`);
}

async function highlighted(page: Page, value: string, shown = true): Promise<void> {
	await expect(item(page, value)).toHaveAttribute('aria-selected', 'true');
	if (shown) await expect(item(page, value)).toBeVisible();
}

async function plain(page: Page, value: string, shown: boolean): Promise<void> {
	await expect(item(page, value)).toHaveAttribute('aria-selected', 'false');
	await (shown ? expect(item(page, value)).toBeVisible() : expect(item(page, value)).toBeHidden());
}

async function filters(page: Page): Promise<void> {
	const input = page.getByRole('combobox');
	await highlighted(page, 'Calendar');
	await plain(page, 'Billing', true);
	for (const query of ['bil', 'BIL']) {
		await input.pressSequentially(query);
		await plain(page, 'Calendar', false);
		await highlighted(page, 'Billing');
		await input.clear();
		await highlighted(page, 'Calendar');
		await plain(page, 'Billing', true);
	}
	for (const query of ['ca', 'CA']) {
		await input.pressSequentially(query);
		await highlighted(page, 'Calendar');
		await plain(page, 'Billing', false);
		await plain(page, 'Calculator', true);
		await input.clear();
	}
}

test.describe('command-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'command-next--default');
	});

	test('highlights the first item, filters by typing in any case, and a click highlights billing [old-cmd-3]', async ({
		page,
	}) => {
		await checkA11y(page, STORY_ROOT, A11Y);
		await page.getByRole('combobox').focus();
		await filters(page);
		await item(page, 'Billing').click();
		await highlighted(page, 'Billing');
	});

	test('filters by typing, and the arrows move the highlight past the disabled item [old-cmd-4, cmd-5]', async ({
		page,
	}) => {
		await page.getByRole('combobox').focus();
		await filters(page);
		await highlighted(page, 'Calendar');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await highlighted(page, 'Billing');
		await page.keyboard.press('ArrowUp');
		await page.keyboard.press('ArrowUp');
		await highlighted(page, 'Calculator');
		await page.keyboard.press('ArrowUp');
		await plain(page, 'Search Emoji', true);
		await highlighted(page, 'Calendar');
	});

	test('has an accessible input, list and items with no WCAG A/AA violations [old-cmd-5, cmd-12]', async ({ page }) => {
		await checkA11y(page, STORY_ROOT, A11Y);
		const input = page.getByRole('combobox');
		await expect(input).toHaveAttribute('aria-controls', (await page.getByRole('listbox').getAttribute('id')) ?? '');
		await expect(input).toHaveAttribute(
			'aria-activedescendant',
			(await item(page, 'Calendar').getAttribute('id')) ?? '',
		);
		await expect(page.getByRole('option')).toHaveCount(6);
	});

	test('keeps the highlight when Home and End move the caret', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.pressSequentially('s');
		await page.keyboard.press('ArrowDown');
		await highlighted(page, 'Settings');
		await page.keyboard.press('Home');
		await page.keyboard.press('End');
		await highlighted(page, 'Settings');
		await expect(input).toHaveJSProperty('selectionStart', 1);
	});
});

test.describe('command-next with a bound search', () => {
	test('shows only the items that match the bound search [old-cmd-8, cmd-14]', async ({ page }) => {
		await gotoStory(page, 'command-next--bound-search');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expect(page.getByRole('combobox')).toHaveValue('S');
		await expect(page.locator('[data-slot="command-item"]:visible')).toHaveCount(2);
		await expect(item(page, 'Search Emoji')).toBeVisible();
		await expect(item(page, 'Settings')).toBeVisible();
	});
});
