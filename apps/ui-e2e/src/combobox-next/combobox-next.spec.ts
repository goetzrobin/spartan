import type { Page } from '@playwright/test';
import { STORY_ROOT, checkA11y, expect, gotoStory, settle, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

const POPUP = '[data-slot="combobox-content"]';

function option(page: Page, name: string) {
	return page.getByRole('option', { name, exact: true });
}

async function expectOptions(page: Page, names: readonly string[]): Promise<void> {
	await expect(page.getByRole('option')).toHaveCount(names.length);
	for (const [index, name] of names.entries()) {
		await expect(page.getByRole('option').nth(index)).toHaveAccessibleName(name);
	}
}

test.describe('combobox-next default', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'combobox-next--default');
	});

	test('is accessible closed and open', async ({ page }) => {
		await checkA11y(page, STORY_ROOT, a11yRules);
		await page.locator('#fruit-trigger').click();
		await expect(page.getByRole('listbox')).toBeVisible();
		await settle(page);
		await checkA11y(page, POPUP, a11yRules);
	});

	test('wires the input to the list it controls while open', async ({ page }) => {
		const input = page.getByRole('combobox');
		await expect(input).toHaveAttribute('aria-expanded', 'false');
		await expect(input).not.toHaveAttribute('aria-controls');
		await input.click();
		await expect(input).toHaveAttribute('aria-expanded', 'true');
		const listId = await page.getByRole('listbox').getAttribute('id');
		expect(listId).toBeTruthy();
		await expect(input).toHaveAttribute('aria-controls', listId ?? '');
	});

	test('filters while typing, follows the arrow keys and picks with Enter', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('an');
		await expectOptions(page, ['Banana', 'Mango']);
		await page.keyboard.press('ArrowDown');
		const banana = option(page, 'Banana');
		await expect(banana).toHaveAttribute('data-highlighted', '');
		await expect(input).toHaveAttribute('aria-activedescendant', (await banana.getAttribute('id')) ?? '');
		await page.keyboard.press('ArrowDown');
		await expect(option(page, 'Mango')).toHaveAttribute('data-highlighted', '');
		await page.keyboard.press('Enter');
		await expect(input).toHaveValue('Mango');
		await expect(page.getByRole('listbox')).toBeHidden();
		await expect(input).toHaveAttribute('aria-expanded', 'false');
	});

	test('shows the empty part when nothing matches', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('kiwi');
		await expect(page.getByRole('option')).toHaveCount(0);
		await expect(page.getByText('No fruit found.')).toBeVisible();
	});

	test('keeps the always-mounted empty part hidden while items are listed', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await expect(page.getByRole('option')).not.toHaveCount(0);
		await expect(page.getByText('No fruit found.')).toBeAttached();
		await expect(page.getByText('No fruit found.')).toBeHidden();
	});

	test('picks with a click, marks the item selected and shows it again unfiltered', async ({ page }) => {
		const input = page.getByRole('combobox');
		await page.locator('#fruit-trigger').click();
		await option(page, 'Apple').click();
		await expect(input).toHaveValue('Apple');
		await expect(page.getByRole('listbox')).toBeHidden();
		await page.locator('#fruit-trigger').click();
		await expectOptions(page, ['Apple', 'Banana', 'Mango']);
		await expect(option(page, 'Apple')).toHaveAttribute('aria-selected', 'true');
		await expect(option(page, 'Banana')).toHaveAttribute('aria-selected', 'false');
	});

	test('closes with Escape and keeps the typed text', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('ma');
		await expect(page.getByRole('listbox')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('listbox')).toBeHidden();
		await expect(input).toBeFocused();
	});

	test('clears the value with the clear button', async ({ page }) => {
		const input = page.getByRole('combobox');
		await page.locator('#fruit-trigger').click();
		await option(page, 'Banana').click();
		await expect(input).toHaveValue('Banana');
		await page.locator('#fruit-clear').click();
		await expect(input).toHaveValue('');
		await expect(input).toBeFocused();
	});
});

test.describe('combobox-next multiple', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'combobox-next--multiple');
	});

	test('is accessible closed and open', async ({ page }) => {
		await checkA11y(page, STORY_ROOT, a11yRules);
		await page.getByRole('combobox').click();
		await expect(page.getByRole('listbox')).toBeVisible();
		await settle(page);
		await checkA11y(page, POPUP, a11yRules);
	});

	test('keeps the list open while picking and marks every pick selected', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await expect(page.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
		await option(page, 'Apple').click();
		await option(page, 'Mango').click();
		await expect(page.getByRole('listbox')).toBeVisible();
		await expect(option(page, 'Apple')).toHaveAttribute('aria-selected', 'true');
		await expect(option(page, 'Mango')).toHaveAttribute('aria-selected', 'true');
		await expect(option(page, 'Banana')).toHaveAttribute('aria-selected', 'false');
		await option(page, 'Apple').click();
		await expect(option(page, 'Apple')).toHaveAttribute('aria-selected', 'false');
	});

	test('drops the last pick with Backspace in the empty input', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await option(page, 'Apple').click();
		await option(page, 'Banana').click();
		await input.focus();
		await page.keyboard.press('Backspace');
		await expect(option(page, 'Banana')).toHaveAttribute('aria-selected', 'false');
		await expect(option(page, 'Apple')).toHaveAttribute('aria-selected', 'true');
	});

	test('closes after a pick from a filtered list and clears the query', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('ban');
		await expectOptions(page, ['Banana']);
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('Enter');
		await expect(page.getByRole('listbox')).toBeHidden();
		await expect(input).toHaveValue('');
		await input.click();
		await expectOptions(page, ['Apple', 'Banana', 'Mango']);
		await expect(option(page, 'Banana')).toHaveAttribute('aria-selected', 'true');
	});
});

test.describe('combobox-next input group', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'combobox-next--input-group');
	});

	test('is accessible closed and open', async ({ page }) => {
		await checkA11y(page, STORY_ROOT, a11yRules);
		await page.locator('#fruit-trigger').click();
		await expect(page.getByRole('listbox')).toBeVisible();
		await settle(page);
		await checkA11y(page, POPUP, a11yRules);
	});

	test('opens from the free area of the box, with a focus ring and a popup as wide as the box', async ({ page }) => {
		const group = page.locator('[data-slot="input-group"]');
		await expect(group).toHaveCSS('box-shadow', /^(?!.*3px).*$/);
		const size = await group.boundingBox();
		const free = { x: (size?.width ?? 0) - 4, y: (size?.height ?? 0) / 2 };
		const pressed = await group.evaluate((element, at) => {
			const box = element.getBoundingClientRect();
			return document.elementFromPoint(box.x + at.x, box.y + at.y)?.closest('input, button') ?? null;
		}, free);
		expect(pressed).toBeNull();
		await group.click({ position: free });
		await expect(page.getByRole('listbox')).toBeVisible();
		await expect(page.getByRole('combobox')).toBeFocused();
		await expect(group).toHaveCSS('box-shadow', /0px 0px 0px 3px/);
		await settle(page);
		const [box, popup] = await Promise.all([group.boundingBox(), page.locator(POPUP).boundingBox()]);
		expect(Math.round(popup?.width ?? 0)).toBe(Math.round(box?.width ?? -1));
		expect(Math.round(popup?.x ?? 0)).toBe(Math.round(box?.x ?? -1));
	});

	test('shows the clear button in the place of the arrow while a fruit is picked', async ({ page }) => {
		const arrow = page.locator('#fruit-trigger');
		const clear = page.locator('#fruit-clear');
		await expect(arrow).toBeVisible();
		await expect(clear).toBeHidden();
		await arrow.click();
		await option(page, 'Banana').click();
		await expect(page.getByRole('combobox')).toHaveValue('Banana');
		await expect(clear).toBeVisible();
		await expect(arrow).toBeHidden();
		await clear.click();
		await expect(page.getByRole('combobox')).toHaveValue('');
		await expect(arrow).toBeVisible();
	});
});

test.describe('combobox-next invalid', () => {
	test('announces both inputs and draws one error border on each box', async ({ page }) => {
		await gotoStory(page, 'combobox-next--invalid');
		await checkA11y(page, STORY_ROOT, a11yRules);
		await expect(page.locator('#fruit')).toHaveAttribute('aria-invalid', 'true');
		await expect(page.locator('#fruits')).toHaveAttribute('aria-invalid', 'true');
		for (const slot of ['input-group', 'combobox-chips']) {
			await expect(page.locator(`[data-slot="${slot}"]`)).toHaveCSS('box-shadow', /0px 0px 0px 3px/);
		}
		await expect(page.locator('#fruit-trigger')).toHaveCSS('box-shadow', /^(?!.*3px).*$/);
	});
});
