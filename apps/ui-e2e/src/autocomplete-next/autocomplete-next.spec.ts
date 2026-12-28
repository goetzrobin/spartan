import type { Locator, Page } from '@playwright/test';
import { STORY_ROOT, checkA11y, expect, gotoStory, settle, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

const POPUP = '[data-slot="autocomplete-content"]';

function option(page: Page, name: string) {
	return page.getByRole('option', { name, exact: true });
}

async function expectOptions(page: Page, names: readonly string[]): Promise<void> {
	await expect(page.getByRole('option')).toHaveCount(names.length);
	for (const [index, name] of names.entries()) {
		await expect(page.getByRole('option').nth(index)).toHaveAccessibleName(name);
	}
}

test.describe('autocomplete-next default', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'autocomplete-next--default');
	});

	test('should render autocomplete input [old-ac-15]', async ({ page }) => {
		const input = page.getByRole('combobox');
		await expect(input).toBeVisible();
		await expect(input).toHaveAttribute('placeholder', 'Search fruits');
		await expect(input).toHaveAttribute('aria-expanded', 'false');
		await expect(input).toHaveAttribute('aria-autocomplete', 'list');
	});

	test('should pass accessibility checks [old-ac-18]', async ({ page }) => {
		await checkA11y(page, STORY_ROOT, a11yRules);
	});

	test('should pass accessibility checks when opened [old-ac-19]', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('a');
		await expect(page.getByRole('listbox')).toBeVisible();
		await settle(page);
		await checkA11y(page, STORY_ROOT, a11yRules);
		await checkA11y(page, POPUP, a11yRules);
	});

	test('wires the input to the list it controls while open', async ({ page }) => {
		const input = page.getByRole('combobox');
		await expect(input).not.toHaveAttribute('aria-controls');
		await input.click();
		await page.keyboard.press('ArrowDown');
		await expect(input).toHaveAttribute('aria-expanded', 'true');
		const listId = await page.getByRole('listbox').getAttribute('id');
		expect(listId).toBeTruthy();
		await expect(input).toHaveAttribute('aria-controls', listId ?? '');
	});

	test('should show options when typing [old-ac-16]', async ({ page }) => {
		const input = page.getByRole('combobox');
		await expect(page.getByRole('listbox')).toHaveCount(0);
		await input.click();
		await input.pressSequentially('an');
		await expect(page.getByRole('listbox')).toBeVisible();
		await expectOptions(page, ['Banana', 'Mango']);
	});

	test('should select an option [old-ac-17]', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('an');
		await option(page, 'Mango').click();
		await expect(input).toHaveValue('Mango');
		await expect(page.getByRole('listbox')).toBeHidden();
	});

	test('should select highlighted option on enter [old-ac-14]', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('an');
		await expectOptions(page, ['Banana', 'Mango']);
		await page.keyboard.press('ArrowDown');
		const banana = option(page, 'Banana');
		await expect(banana).toHaveAttribute('data-highlighted', '');
		await expect(input).toHaveAttribute('aria-activedescendant', (await banana.getAttribute('id')) ?? '');
		await page.keyboard.press('Enter');
		await expect(page.getByRole('listbox')).toBeHidden();
		await expect(input).toHaveValue('Banana');
	});

	test('shows the empty part when nothing matches', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('kiwi');
		await expect(page.getByRole('option')).toHaveCount(0);
		await expect(page.getByText('No fruit found.')).toBeVisible();
	});

	test('closes with Escape, keeps the typed text and clears it with the clear button', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('ma');
		await expect(page.getByRole('listbox')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('listbox')).toBeHidden();
		await expect(input).toBeFocused();
		await expect(input).toHaveValue('ma');
		await page.locator('#fruit-clear').click();
		await expect(input).toHaveValue('');
		await expect(input).toBeFocused();
	});
});

test.describe('autocomplete-next inline completion', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'autocomplete-next--inline-completion');
	});

	test('is accessible closed and open', async ({ page }) => {
		await checkA11y(page, STORY_ROOT, a11yRules);
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('a');
		await expect(page.getByRole('listbox')).toBeVisible();
		await settle(page);
		await checkA11y(page, POPUP, a11yRules);
	});

	test('shows the highlighted item in the input and keeps the list filtered by the typed text', async ({ page }) => {
		const input = page.getByRole('combobox');
		await expect(input).toHaveAttribute('aria-autocomplete', 'both');
		await input.click();
		await input.pressSequentially('a');
		await expectOptions(page, ['Amsterdam', 'Athens']);
		await page.keyboard.press('ArrowDown');
		await expect(input).toHaveValue('Amsterdam');
		await page.keyboard.press('ArrowDown');
		await expect(input).toHaveValue('Athens');
		await expectOptions(page, ['Amsterdam', 'Athens']);
		await page.keyboard.press('Escape');
		await expect(page.getByRole('listbox')).toBeHidden();
		await expect(input).toHaveValue('a');
	});
});

test.describe('autocomplete-next in a form', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'autocomplete-next--in-a-form');
	});

	test('should work within a form [old-ac-20]', async ({ page }) => {
		const input = page.getByRole('combobox');
		await expect(page.locator('form')).toHaveCount(1);
		await expect(input).toHaveValue('Marty McFly');
		await input.clear();
		await input.pressSequentially('Doc');
		await option(page, 'Doc Brown').click();
		await expect(input).toHaveValue('Doc Brown');
		await expect(page.getByTestId('form-value')).toHaveText('Doc Brown');
	});

	test('should close popup when tabbing out [old-ac-12]', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.clear();
		await input.pressSequentially('Doc');
		await expect(page.getByRole('listbox')).toBeVisible();
		await page.keyboard.press('Tab');
		await expect(page.getByRole('button', { name: 'Save' })).toBeFocused();
		await expect(page.getByRole('listbox')).toBeHidden();
		await expect(input).toHaveAttribute('aria-expanded', 'false');
	});

	test('should not select the highlighted option on tab out [old-ac-13]', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.clear();
		await input.pressSequentially('Doc');
		await expectOptions(page, ['Doc Brown']);
		await page.keyboard.press('ArrowDown');
		await expect(option(page, 'Doc Brown')).toHaveAttribute('data-highlighted', '');
		await page.keyboard.press('Tab');
		await expect(page.getByRole('listbox')).toBeHidden();
		await expect(input).toHaveValue('Doc');
		await expect(page.getByTestId('form-value')).toHaveText('Doc');
	});
});

test.describe('autocomplete-next async', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'autocomplete-next--async');
	});

	test('should show loading state [old-ac-21]', async ({ page }) => {
		const input = page.getByRole('combobox');
		await input.click();
		await input.pressSequentially('test');
		await expect(page.getByRole('status')).toHaveText('Loading…');
		await expectOptions(page, ['test-1', 'test-2', 'test-3', 'test-4', 'test-5']);
		await expect(page.getByRole('status')).toHaveCount(0);
	});
});

function look(locator: Locator) {
	return locator.evaluate((element) => {
		const { borderTopColor, boxShadow, outlineStyle } = getComputedStyle(element);
		return { borderTopColor, boxShadow, outlineStyle };
	});
}

test.describe('autocomplete-next focus ring', () => {
	test('the box around the input shows the focus, and the input adds no outline of its own', async ({ page }) => {
		await gotoStory(page, 'autocomplete-next--default');
		const box = page.locator(`${STORY_ROOT} [data-slot="input-group"]`);
		const input = box.getByRole('combobox');
		const resting = await look(box);
		await page.keyboard.press('Tab');
		await expect(input).toBeFocused();
		await expect.poll(async () => (await look(box)).boxShadow).not.toBe(resting.boxShadow);
		await expect.poll(async () => (await look(box)).borderTopColor).not.toBe(resting.borderTopColor);
		expect((await look(input)).outlineStyle).toBe('none');
		await page.keyboard.press('Tab');
		await expect(input).not.toBeFocused();
		await expect.poll(async () => await look(box)).toEqual(resting);
	});
});

test.describe('autocomplete-next invalid', () => {
	test('the box turns red once the input was left empty, and no longer after a pick', async ({ page }) => {
		await gotoStory(page, 'autocomplete-next--invalid');
		const box = page.locator(`${STORY_ROOT} [data-slot="input-group"]`);
		const input = box.getByRole('combobox');
		const resting = await look(box);
		await input.focus();
		await page.getByRole('button', { name: 'Next field' }).focus();
		await expect(input).toHaveAttribute('aria-invalid', 'true');
		await expect.poll(async () => (await look(box)).borderTopColor).not.toBe(resting.borderTopColor);
		await expect.poll(async () => (await look(box)).boxShadow).not.toBe(resting.boxShadow);
		await expect(box.locator('[data-matches-spartan-invalid]')).toHaveCount(1);
		await settle(page);
		await checkA11y(page, STORY_ROOT, a11yRules);
		await input.click();
		await input.pressSequentially('Doc');
		await option(page, 'Doc Brown').click();
		await expect(input).not.toHaveAttribute('aria-invalid');
		await page.getByRole('button', { name: 'Next field' }).focus();
		await expect.poll(async () => await look(box)).toEqual(resting);
	});
});

const SIDE_OFFSET = 6;
const ICON_BUTTON_SIZE = 24;

async function box(locator: Locator) {
	const rect = await locator.boundingBox();
	if (rect === null) throw new Error('The element has no box. It is not rendered. Fix: wait until it is visible.');
	return rect;
}

test.describe('autocomplete-next popup position', () => {
	test('the popup stands 6 px under the input group and is as wide as it, also after typing', async ({ page }) => {
		await gotoStory(page, 'autocomplete-next--default');
		const group = page.locator(`${STORY_ROOT} [data-slot="input-group"]`);
		await page.getByRole('combobox').pressSequentially('a');
		await expect(option(page, 'Apple')).toBeVisible();
		await settle(page);
		const anchor = await box(group);
		const popup = await box(page.locator(POPUP));
		expect(popup.y - (anchor.y + anchor.height)).toBeCloseTo(SIDE_OFFSET, 0);
		expect(popup.x).toBeCloseTo(anchor.x, 0);
		expect(popup.width).toBeCloseTo(anchor.width, 0);
	});
});

test.describe('autocomplete-next with trigger', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'autocomplete-next--with-trigger');
	});

	test('is accessible closed and open', async ({ page }) => {
		await checkA11y(page, STORY_ROOT, a11yRules);
		await page.getByRole('button', { name: 'Open fruits' }).click();
		await expect(option(page, 'Apple')).toBeVisible();
		await settle(page);
		await checkA11y(page, STORY_ROOT, a11yRules);
		await checkA11y(page, POPUP, a11yRules);
	});

	test('the trigger is the small ghost button of the input group and opens the popup under the group', async ({
		page,
	}) => {
		const group = page.locator(`${STORY_ROOT} [data-slot="input-group"]`);
		const trigger = page.getByRole('button', { name: 'Open fruits' });
		const size = await box(trigger);
		expect(size.width).toBe(ICON_BUTTON_SIZE);
		expect(size.height).toBe(ICON_BUTTON_SIZE);
		const resting = await trigger.evaluate((element) => getComputedStyle(element).backgroundColor);
		await trigger.click();
		await expect(option(page, 'Apple')).toBeVisible();
		await settle(page);
		await page.mouse.move(0, 0);
		await expect.poll(() => trigger.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(resting);
		const anchor = await box(group);
		const popup = await box(page.locator(POPUP));
		expect(popup.y - (anchor.y + anchor.height)).toBeCloseTo(SIDE_OFFSET, 0);
		expect(popup.x).toBeCloseTo(anchor.x, 0);
		expect(popup.width).toBeCloseTo(anchor.width, 0);
	});

	test('the clear button takes the place of the trigger while the input has text', async ({ page }) => {
		const trigger = page.getByRole('button', { name: 'Open fruits' });
		const clear = page.getByRole('button', { name: 'Clear' });
		await expect(clear).toBeHidden();
		const place = await box(trigger);
		await page.getByRole('combobox').pressSequentially('ban');
		await expect(trigger).toBeHidden();
		expect(await box(clear)).toEqual(place);
		await clear.click();
		await expect(clear).toBeHidden();
		expect(await box(trigger)).toEqual(place);
	});
});
