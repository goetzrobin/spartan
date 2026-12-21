import type { Page } from '@playwright/test';
import { checkA11y, expect, gotoStory, settle, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
		region: { enabled: false },
	},
};

test.describe('select-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'select-next--default');
	});

	test('opens on click over the trigger, with the listbox inside the popup', async ({ page }) => {
		const trigger = page.locator('#fruit');
		const popup = page.locator('#fruit-list');
		const listbox = popup.getByRole('listbox');
		await expect(trigger).toHaveRole('combobox');
		await expect(trigger).toHaveAccessibleName('Fruit');
		await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await expect(trigger).toHaveText('Select a fruit');
		await checkA11y(page, undefined, a11yRules);

		await trigger.click();
		await expect(popup).toBeVisible();
		await expect(popup).not.toHaveAttribute('data-starting-style');
		await expect(popup).toHaveAttribute('role', 'presentation');
		await expect(popup).toHaveAttribute('data-side', 'none');
		await expect(popup).toHaveAttribute('data-align-trigger', 'true');
		await expect(listbox).toHaveCount(1);
		await expect(page.getByRole('listbox')).toHaveCount(1);
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		const listboxId = await listbox.getAttribute('id');
		expect(listboxId).toBeTruthy();
		await expect(trigger).toHaveAttribute('aria-controls', listboxId ?? '');
		await expect(page.locator('#apple')).toHaveRole('option');
		await expect(listbox.getByRole('option')).toHaveCount(5);
		await expect(page.getByRole('option')).toHaveCount(5);
		await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
		await checkA11y(page, undefined, a11yRules);

		const triggerBox = await trigger.boundingBox();
		const box = await popup.boundingBox();
		const listBox = await listbox.boundingBox();
		if (!triggerBox || !box || !listBox) throw new Error('No box');
		expect(box.y).toBeLessThanOrEqual(triggerBox.y + 1);
		expect(box.y + box.height).toBeGreaterThanOrEqual(triggerBox.y + triggerBox.height - 1);
		expect(box.width).toBeGreaterThanOrEqual(triggerBox.width - 1);
		expect(listBox.y).toBeGreaterThanOrEqual(box.y - 1);
		expect(listBox.y + listBox.height).toBeLessThanOrEqual(box.y + box.height + 1);
	});

	test('opens with the keyboard, moves with the arrow keys and selects with Enter', async ({ page }) => {
		const trigger = page.locator('#fruit');
		const list = page.locator('#fruit-list');
		await trigger.focus();
		await page.keyboard.press('Enter');
		await expect(list).toBeVisible();
		await expect(page.locator('#apple')).toHaveAttribute('data-highlighted', '');
		await expect(page.locator('#apple')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#banana')).toBeFocused();
		await page.keyboard.press('End');
		await expect(page.locator('#pineapple')).toBeFocused();
		await page.keyboard.press('Home');
		await expect(page.locator('#apple')).toBeFocused();
		await page.keyboard.press('g');
		await expect(page.locator('#grapes')).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(list).toBeHidden();
		await expect(trigger).toHaveText('Grapes');
		await expect(trigger).toBeFocused();
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');

		await page.keyboard.press('ArrowDown');
		await expect(list).toBeVisible();
		await expect(page.locator('#grapes')).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('#grapes')).toBeFocused();
	});

	test('closes on Escape without changing the value and returns focus to the trigger', async ({ page }) => {
		const trigger = page.locator('#fruit');
		const list = page.locator('#fruit-list');
		await trigger.click();
		await expect(list).toBeVisible();
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('Escape');
		await expect(list).toBeHidden();
		await expect(trigger).toHaveText('Select a fruit');
		await expect(trigger).toHaveAttribute('data-placeholder', '');
		await expect(trigger).toBeFocused();
	});

	test('selects an item on click, shows its label in the trigger and ticks it in the list', async ({ page }) => {
		const trigger = page.locator('#fruit');
		const list = page.locator('#fruit-list');
		await trigger.click();
		await page.locator('#banana').hover();
		await expect(page.locator('#banana')).toHaveAttribute('data-highlighted', '');
		await page.locator('#banana').click();
		await expect(list).toBeHidden();
		await expect(trigger).toHaveText('Banana');
		await expect(trigger).not.toHaveAttribute('data-placeholder');

		await trigger.click();
		await expect(list).toBeVisible();
		await expect(page.locator('#banana')).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('#banana [data-slot="select-item-indicator"]')).toBeVisible();
		await expect(page.locator('#apple [data-slot="select-item-indicator"]')).toBeHidden();
		await checkA11y(page, undefined, a11yRules);
	});

	test('a press outside closes the list', async ({ page }) => {
		const list = page.locator('#fruit-list');
		await page.locator('#fruit').click();
		await expect(list).toBeVisible();
		await page.mouse.click(10, 10);
		await expect(list).toBeHidden();
	});
});

test.describe('select-next parts', () => {
	test('groups are named by their labels and divided by a separator', async ({ page }) => {
		await gotoStory(page, 'select-next--groups');
		await checkA11y(page, undefined, a11yRules);
		await page.locator('#food').click();
		await expect(page.locator('#food-list')).toBeVisible();
		await expect(page.locator('#fruits')).toHaveRole('group');
		await expect(page.locator('#fruits')).toHaveAttribute('aria-labelledby', 'fruits-label');
		await expect(page.locator('#vegetables')).toHaveAttribute('aria-labelledby', 'vegetables-label');
		await expect(page.locator('#separator')).toHaveAttribute('role', 'presentation');
		await settle(page);
		await checkA11y(page, undefined, a11yRules);

		await page.locator('#food').press('Escape');
		await page.locator('#food').focus();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#apple')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#carrot')).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(page.locator('#food')).toHaveText('Carrot');
	});

	test('a disabled item is not selected by a click or by Enter', async ({ page }) => {
		await gotoStory(page, 'select-next--disabled-item');
		const trigger = page.locator('#fruit');
		const list = page.locator('#fruit-list');
		await trigger.click();
		await expect(list).toBeVisible();
		await expect(page.locator('#banana')).toHaveAttribute('aria-disabled', 'true');
		await expect(page.locator('#banana')).toHaveAttribute('data-disabled', '');
		await page.locator('#banana').click({ force: true });
		await expect(list).toBeVisible();
		await expect(trigger).toHaveText('Select a fruit');
		await checkA11y(page, undefined, a11yRules);
	});

	test('a multiple select stays open, toggles each item and lists the chosen labels', async ({ page }) => {
		await gotoStory(page, 'select-next--multiple');
		const trigger = page.locator('#fruit');
		const list = page.locator('#fruit-list');
		await trigger.click();
		await expect(list).toBeVisible();
		await page.locator('#apple').click();
		await page.locator('#grapes').click();
		await expect(list).toBeVisible();
		await expect(trigger).toHaveText('Apple, Grapes');
		await expect(page.locator('#apple [data-slot="select-item-indicator"]')).toBeVisible();
		await expect(page.locator('#banana [data-slot="select-item-indicator"]')).toBeHidden();
		await checkA11y(page, undefined, a11yRules);
		await page.locator('#apple').click();
		await expect(trigger).toHaveText('Grapes');
		await page.keyboard.press('Escape');
		await expect(list).toBeHidden();
		await expect(trigger).toHaveText('Grapes');
	});

	test('a required select in a form is invalid until an item is chosen', async ({ page }) => {
		await gotoStory(page, 'select-next--in-form');
		const trigger = page.locator('#form-fruit');
		await expect(trigger).toHaveAccessibleName('Favourite fruit');
		await expect(page.getByTestId('status')).toHaveText('INVALID');
		await page.locator('#submit').click();
		await expect(page.getByTestId('submitted')).toHaveText('invalid');
		await checkA11y(page, undefined, a11yRules);

		await trigger.click();
		await page.locator('#form-banana').click();
		await expect(page.getByTestId('status')).toHaveText('VALID');
		await expect(page.getByTestId('value')).toHaveText('banana');
		await page.locator('#submit').click();
		await expect(page.getByTestId('submitted')).toHaveText('submitted banana');

		await page.locator('#reset').click();
		await expect(trigger).toHaveText('Select a fruit');
		await expect(page.getByTestId('status')).toHaveText('INVALID');
	});
});

const CLOCK_START = new Date('2026-01-01T00:00:00Z');
const CLOCK_PAUSED = new Date('2026-01-01T01:00:00Z');

async function hoverScrollDown(page: Page): Promise<void> {
	const down = page.locator('#zone-list [data-slot="select-scroll-down-button"]');
	const box = await down.boundingBox();
	if (!box) throw new Error('No box for the scroll down button');
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 1);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 2 });
	await page.clock.runFor(400);
}

test.describe('select-next scroll arrows', () => {
	test.beforeEach(async ({ page }) => {
		await page.clock.install({ time: CLOCK_START });
		await gotoStory(page, 'select-next--scrollable');
		await page.locator('#zone').click();
		await page.clock.runFor(500);
		await expect(page.locator('#zone-list')).toBeVisible();
		await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
		await page.clock.pauseAt(CLOCK_PAUSED);
	});

	test.afterEach(async ({ page }) => {
		await page.mouse.move(0, 0);
		await page.clock.resume();
	});

	test('the arrow at the bottom shows while there is more below and scrolls the list while hovered', async ({
		page,
	}) => {
		const popup = page.locator('#zone-list');
		const listbox = popup.getByRole('listbox');
		const up = popup.locator('[data-slot="select-scroll-up-button"]');
		const down = popup.locator('[data-slot="select-scroll-down-button"]');
		await expect(down).toBeVisible();
		await expect(down).toHaveAttribute('data-visible', '');
		await expect(up).toBeHidden();
		const listBox = await popup.boundingBox();
		const downBox = await down.boundingBox();
		if (!listBox || !downBox) throw new Error('No box');
		expect(Math.abs(downBox.y + downBox.height - (listBox.y + listBox.height))).toBeLessThanOrEqual(1);
		expect(Math.abs(downBox.width - listBox.width)).toBeLessThanOrEqual(1);

		await hoverScrollDown(page);
		expect(await popup.evaluate((element) => element.scrollTop)).toBe(0);
		expect(await listbox.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
		await expect(up).toHaveAttribute('data-visible', '');
		await expect(up).not.toHaveAttribute('hidden');
	});

	test('the arrows stay at the edges of the popup while the list scrolls', async ({ page }) => {
		const list = page.locator('#zone-list');
		await hoverScrollDown(page);
		const listBox = await list.boundingBox();
		const upBox = await list.locator('[data-slot="select-scroll-up-button"]').boundingBox();
		const downBox = await list.locator('[data-slot="select-scroll-down-button"]').boundingBox();
		if (!listBox || !upBox || !downBox) throw new Error('No box');
		expect(Math.abs(upBox.y - listBox.y)).toBeLessThanOrEqual(1);
		expect(Math.abs(downBox.y + downBox.height - (listBox.y + listBox.height))).toBeLessThanOrEqual(1);
	});
});

test.describe('select-next trigger name', () => {
	test('is named by the label that targets it in a form [old-sel-27]', async ({ page }) => {
		await gotoStory(page, 'select-next--in-form');

		await expect(page.locator('#form-fruit')).toHaveAccessibleName('Favourite fruit');
	});

	test('is named by the label of the default story [old-sel-29]', async ({ page }) => {
		await gotoStory(page, 'select-next--default');

		await expect(page.locator('#fruit')).toHaveAccessibleName('Fruit');
	});

	test('is named in the multiple select [old-sel-30]', async ({ page }) => {
		await gotoStory(page, 'select-next--multiple');

		await expect(page.locator('#fruit')).toHaveAccessibleName('Fruits');
	});
});
