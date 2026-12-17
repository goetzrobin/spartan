import type { Page } from '@playwright/test';
import { checkA11y, expect, gotoStory, test } from '../support';

async function pressEach(page: Page, keys: readonly string[]): Promise<void> {
	for (const key of keys) await page.keyboard.press(key);
}

function tabStops(page: Page, root: string): Promise<string[]> {
	return page.locator(`${root} [brnCompositeItem][tabindex="0"]`).evaluateAll((items) => items.map((item) => item.id));
}

test.describe('composite-next', () => {
	test('roves through a toolbar with the arrow keys, Home and End [ng-cmp-28]', async ({ page }) => {
		await gotoStory(page, 'composite-next--default');
		expect(await tabStops(page, '#toolbar')).toEqual(['cut']);

		await page.locator('#before').focus();
		await page.keyboard.press('Tab');
		await expect(page.locator('#cut')).toBeFocused();

		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#copy')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#undo')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#redo')).toBeFocused();
		await expect(page.locator('#redo')).toHaveAttribute('aria-disabled', 'true');
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#help')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#cut')).toBeFocused();

		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#help')).toBeFocused();
		await page.keyboard.press('Home');
		await expect(page.locator('#cut')).toBeFocused();
		await page.keyboard.press('End');
		await expect(page.locator('#help')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#help')).toBeFocused();
		expect(await tabStops(page, '#toolbar')).toEqual(['help']);
	});

	test('keeps one tab stop: Tab leaves the toolbar and comes back to the item it left [ng-cmp-29]', async ({
		page,
	}) => {
		await gotoStory(page, 'composite-next--default');
		await page.locator('#cut').focus();
		await pressEach(page, ['ArrowRight', 'ArrowRight']);
		await expect(page.locator('#undo')).toBeFocused();

		await page.keyboard.press('Tab');
		await expect(page.locator('#after')).toBeFocused();
		expect(await tabStops(page, '#toolbar')).toEqual(['undo']);

		await page.keyboard.press('Shift+Tab');
		await expect(page.locator('#undo')).toBeFocused();
		await page.keyboard.press('Shift+Tab');
		await expect(page.locator('#before')).toBeFocused();

		await page.locator('#copy').click();
		await expect.poll(() => tabStops(page, '#toolbar')).toEqual(['copy']);
	});

	test('uses the keys of its axis and of its text direction [ng-cmp-30]', async ({ page }) => {
		await gotoStory(page, 'composite-next--vertical');
		expect(await tabStops(page, '#list')).toEqual(['sent']);
		await page.locator('#inbox').focus();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#inbox')).toBeFocused();
		await page.keyboard.press('ArrowUp');
		await expect(page.locator('#inbox')).toBeFocused();
		await pressEach(page, ['ArrowDown', 'ArrowDown', 'ArrowDown']);
		await expect(page.locator('#sent')).toBeFocused();

		await gotoStory(page, 'composite-next--right-to-left');
		await page.locator('#start').focus();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#center')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#start')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#end')).toBeFocused();
	});

	test('moves through a grid by row and column and skips the disabled cell [ng-cmp-31]', async ({ page }) => {
		await gotoStory(page, 'composite-next--grid');
		await page.locator('#cell-1').focus();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#cell-4')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#cell-6')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#cell-4')).toBeFocused();

		await page.locator('#cell-2').focus();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#cell-8')).toBeFocused();
		await page.keyboard.press('End');
		await expect(page.locator('#cell-9')).toBeFocused();
		await page.keyboard.press('Home');
		await expect(page.locator('#cell-1')).toBeFocused();
		expect(await tabStops(page, '#grid')).toEqual(['cell-1']);
	});

	test('has no accessibility violations [ng-cmp-32]', async ({ page }) => {
		await gotoStory(page, 'composite-next--default');
		await checkA11y(page, '#toolbar');
		await gotoStory(page, 'composite-next--grid');
		await checkA11y(page, '#grid');
	});
});
