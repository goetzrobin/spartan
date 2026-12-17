import type { Page } from '@playwright/test';
import { expect, gotoStory, test } from '../support';

// The trigger background follows keyboard focus (`focus-visible`), not any focus. A click focuses the trigger in
// Chrome and the menu leaves focus there, so with `focus:bg-muted` the clicked trigger stayed highlighted while
// another trigger's panel was open.

const STYLES = ['nova', 'vega', 'lyra', 'maia', 'mira', 'luma'] as const;

async function useStyle(page: Page, style: string): Promise<void> {
	await page.evaluate((style) => {
		const root = document.querySelector('#test-root');
		if (root === null) throw new Error('No #test-root');
		for (const name of [...root.classList]) if (name.startsWith('style-')) root.classList.remove(name);
		root.classList.add(`style-${style}`);
	}, style);
	// The new style starts color transitions; read colors only after they end.
	await page.waitForFunction(() => document.getAnimations().length === 0);
}

const background = (page: Page, selector: string): Promise<string> =>
	page.locator(selector).evaluate((el) => getComputedStyle(el).backgroundColor);

for (const style of STYLES) {
	test(`${style}: a clicked trigger loses its background when the pointer opens another trigger, and Tab still shows it`, async ({
		page,
	}) => {
		await gotoStory(page, 'navigation-menu-next--default');
		await useStyle(page, style);
		const closed = await background(page, '#docs');

		await page.locator('#products').hover();
		await expect(page.locator('#analytics')).toBeVisible();
		await page.locator('#products').click();
		await page.locator('#docs').hover();
		await expect(page.locator('#guide')).toBeVisible();

		await expect(page.locator('#products')).toBeFocused();
		await expect(page.locator('#products')).toHaveCSS('background-color', closed);

		await gotoStory(page, 'navigation-menu-next--default');
		await useStyle(page, style);
		for (let i = 0; i < 10 && !(await page.locator('#products').evaluate((el) => el === document.activeElement)); i++) {
			await page.keyboard.press('Tab');
		}
		await expect(page.locator('#products')).toBeFocused();
		await expect.poll(() => background(page, '#products')).not.toBe(closed);
	});
}
