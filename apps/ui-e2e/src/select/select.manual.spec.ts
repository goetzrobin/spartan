import type { Locator, Page } from '@playwright/test';
import { expect, forceClick, gotoStory, test } from '../support';

async function attribute(locator: Locator, name: string): Promise<string> {
	const value = await locator.getAttribute(name);
	if (value === null) throw new Error(`Expected the element to have the attribute ${name}`);
	return value;
}

function caseless(text: string): RegExp {
	return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

async function verifySelectSetup(page: Page, { disabled = false, groups = false } = {}): Promise<void> {
	const trigger = page.locator('[brnselecttrigger]');

	await expect(trigger.first()).toHaveId('hlm-select-trigger-0');
	await expect(trigger.first()).toHaveAttribute('role', 'combobox');
	await expect(trigger.first()).toHaveAttribute('aria-haspopup', 'listbox');
	await expect(trigger.first()).toHaveAttribute('aria-expanded', 'false');

	if (!disabled) {
		await trigger.click();

		await expect(page.locator('hlm-select-content>div').first()).toHaveAttribute('role', 'listbox');

		const item = page.locator('hlm-select-item').first();
		await expect(item).toHaveAttribute('role', 'option');
		await expect(item).toHaveAttribute('aria-selected', 'false');
		await expect(item).toHaveAttribute('aria-disabled', 'false');

		if (groups) {
			const group = page.locator('hlm-select-group');
			await expect(group).not.toHaveCount(0);
			const count = await group.count();
			for (let index = 0; index < count; index++) {
				await expect(group.nth(index)).toHaveAttribute('role', 'group');
				const labelId = await attribute(group.nth(index).locator('hlm-select-label').first(), 'id');
				await expect(group.nth(index)).toHaveAttribute('aria-labelledby', labelId);
			}
		}

		await page.locator('body').click();
		await expect(trigger).toBeFocused();
		await expect(trigger.first()).toHaveAttribute('aria-expanded', 'false');
	}
}

test.describe('select', () => {
	test.describe('default', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'select--default');
		});

		test('click on trigger should open and close it content [sel-447, sel-448, ngsel-55, ngsel-56, ngsel-105, nglb-1, nglb-19, nglb-20]', async ({
			page,
		}) => {
			await verifySelectSetup(page);
			await page.locator('[brnselecttrigger]').click();
			await expect(page.locator('[brnselecttrigger]').first()).toHaveAttribute('aria-expanded', 'true');
			await page.locator('body').click();
			await expect(page.locator('[brnselecttrigger]').first()).toHaveAttribute('aria-expanded', 'false');
		});

		test('click outside should close the content [sel-502, ngsel-20, ngsel-31]', async ({ page }) => {
			await verifySelectSetup(page);
			await page.locator('[brnselecttrigger]').click();
			await expect(page.locator('[brnselecttrigger]').first()).toHaveAttribute('aria-expanded', 'true');
			await page.locator('body').click();
			await expect(page.locator('[brnselecttrigger]').first()).toHaveAttribute('aria-expanded', 'false');
		});

		test('second click on trigger should close the content [sel-504, ngsel-57]', async ({ page }) => {
			await verifySelectSetup(page);
			await page.locator('[brnselecttrigger]').click();
			await expect(page.locator('[brnselecttrigger]').first()).toHaveAttribute('aria-expanded', 'true');
			await page.locator('[brnselecttrigger]').click();
			await expect(page.locator('[brnselecttrigger]').first()).toHaveAttribute('aria-expanded', 'false');
		});

		test('should close after selecting an option in single mode [sel-93, sel-337, ngsel-7, ngsel-8, ngsel-60, nglb-4, nglb-42, nglb-98]', async ({
			page,
		}) => {
			await verifySelectSetup(page);
			await page.locator('[brnselecttrigger]').click();

			const optionValue = await attribute(page.locator('hlm-select-item').nth(0), 'value');
			await page.locator('hlm-select-item').nth(0).click();
			await expect(page.locator('hlm-select-content')).toHaveCount(0);
			await expect(page.locator('[brnselecttrigger]').first()).toHaveAttribute('aria-expanded', 'false');
			await expect(page.locator('hlm-select-value').filter({ hasText: caseless(optionValue) })).not.toHaveCount(0);
		});
	});

	test.describe('multiple', () => {
		// Playwright rejects two tests with the same title in one file.
		test('should stay open after selecting an option in multi mode [sel-315, ngsel-11, ngsel-74, nglb-6, nglb-47, nglb-100]', async ({
			page,
		}) => {
			await gotoStory(page, 'select--multiple');
			await verifySelectSetup(page);
			await page.locator('[brnselecttrigger]').click();
			await expect(page.locator('hlm-select-content')).not.toHaveCount(0);
			await page.locator('hlm-select-item').nth(0).click();
			await expect(page.locator('hlm-select-content')).not.toHaveCount(0);

			const optionValue = await attribute(page.locator('hlm-select-item').nth(0), 'value');
			await page.locator('hlm-select-item').nth(1).click();
			const optionValue2 = await attribute(page.locator('hlm-select-item').nth(1), 'value');
			await expect(page.locator('hlm-select-trigger').filter({ hasText: caseless(optionValue) })).not.toHaveCount(0);
			await expect(page.locator('hlm-select-trigger').filter({ hasText: caseless(optionValue2) })).not.toHaveCount(0);

			await page.locator('body').click();
			await expect(page.locator('hlm-select-content')).toHaveCount(0);
			await expect(page.locator('[brnselecttrigger]').first()).toHaveAttribute('aria-expanded', 'false');
		});

		test('should stay open after selecting an option in multi mode (2) [sel-336]', async ({ page }) => {
			await gotoStory(page, 'select--multiple');
			await verifySelectSetup(page);
			await page.locator('[brnselecttrigger]').click();
			await expect(page.locator('hlm-select-content')).not.toHaveCount(0);
			await page.locator('hlm-select-item').nth(0).click();
			await expect(page.locator('hlm-select-content')).not.toHaveCount(0);

			const optionValue = await attribute(page.locator('hlm-select-item').nth(0), 'value');
			await page.locator('hlm-select-item').nth(1).click();
			const optionValue2 = await attribute(page.locator('hlm-select-item').nth(1), 'value');
			await expect(page.locator('hlm-select-trigger').filter({ hasText: caseless(optionValue) })).not.toHaveCount(0);
			await expect(page.locator('hlm-select-trigger').filter({ hasText: caseless(optionValue2) })).not.toHaveCount(0);

			await page.locator('[brnselecttrigger]').click();
			await expect(page.locator('hlm-select-content')).toHaveCount(0);
			await expect(page.locator('[brnselecttrigger]').first()).toHaveAttribute('aria-expanded', 'false');
		});

		test('should toggle an item on keypress [ngsel-101, selng-15]', async ({ page }) => {
			await gotoStory(page, 'select--multiple');
			await verifySelectSetup(page);
			await page.locator('[brnselecttrigger]').click();

			await expect(page.locator('hlm-select-item').nth(0)).toBeAttached();
			await page.keyboard.press('Enter');
			await expect(page.locator('hlm-select-item').nth(0)).toHaveAttribute('aria-selected', 'true');

			await expect(page.locator('hlm-select-trigger').filter({ hasText: /Apple/i })).not.toHaveCount(0);

			await expect(page.locator('hlm-select-item').nth(0)).toBeAttached();
			await page.keyboard.press('Enter');

			await expect(page.locator('hlm-select-item').nth(0)).toHaveAttribute('aria-selected', 'false');

			await expect(page.locator('hlm-select-trigger')).not.toContainText('Apple');
		});
	});

	test.describe('disabled', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'select--default', { args: 'disabled:true' });
		});

		test('should not open if disabled [sel-378, ngsel-9, ngsel-82]', async ({ page }) => {
			await verifySelectSetup(page, { disabled: true });
			await expect(page.locator('[brnselecttrigger]')).toBeDisabled();
			await forceClick(page.locator('hlm-select-trigger'));
			await expect(page.locator('hlm-select-content')).toHaveCount(0);
		});
	});

	test.describe('scrollable', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'select--scrollable');
		});

		const wheel = async (page: Page, deltaY: number) => {
			const content = page.locator('hlm-select-content');
			await content.scrollIntoViewIfNeeded();
			const box = await content.boundingBox();
			if (!box) throw new Error('hlm-select-content has no box');
			await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
			const before = await content.evaluate((element) => element.scrollTop);
			await page.mouse.wheel(0, deltaY);
			const scrollTopInNextFrame = () =>
				content.evaluate(
					(element) =>
						new Promise<number>((resolve) => {
							requestAnimationFrame(() => resolve(element.scrollTop));
						}),
				);
			await expect.poll(scrollTopInNextFrame, 'the wheel scrolls the list').not.toBe(before);
		};

		test('should be scrollable [sel-85, sel-86, nglb-60, nglb-62, nglb-81, nglb-82, selng-20]', async ({ page }) => {
			await verifySelectSetup(page, { groups: true });
			await page.locator('[brnselecttrigger]').click();
			await expect(page.locator('hlm-select-content')).not.toHaveCount(0);
			await expect(page.locator('hlm-select-scroll-up').first()).toHaveAttribute('data-hidden', '');
			await expect(page.locator('hlm-select-scroll-down')).not.toHaveCount(0);

			await wheel(page, 500);
			await expect(page.locator('hlm-select-scroll-up')).not.toHaveCount(0);
			await expect(page.locator('hlm-select-scroll-down')).not.toHaveCount(0);

			await wheel(page, 2000);
			await expect(page.locator('hlm-select-scroll-up')).not.toHaveCount(0);
			await expect(page.locator('hlm-select-scroll-down').first()).toHaveAttribute('data-hidden', '');

			await wheel(page, -500);
			await expect(page.locator('hlm-select-scroll-up')).not.toHaveCount(0);
			await expect(page.locator('hlm-select-scroll-down')).not.toHaveCount(0);
		});
	});
});
