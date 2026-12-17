import type { Locator } from '@playwright/test';
import { checkA11y, expect, gotoStory, test } from '../support';

async function heightOf(locator: Locator): Promise<number> {
	return locator.evaluate((element) => element.getBoundingClientRect().height);
}

function panelHeight(locator: Locator): Promise<string> {
	return locator.evaluate((element) => (element as HTMLElement).style.getPropertyValue('--collapsible-panel-height'));
}

test.describe('collapsible-next', () => {
	test('toggles with the pointer and the keyboard, and hides the closed panel [col-48, col-51, old-col-7]', async ({
		page,
	}) => {
		await gotoStory(page, 'collapsible-next--default');
		const trigger = page.locator('#default-trigger');
		const content = page.locator('#default-content');
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await expect(trigger).not.toHaveAttribute('aria-controls');
		await expect(content).toBeHidden();
		await checkA11y(page, '#default');

		await trigger.click();
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await expect(trigger).toHaveAttribute('aria-controls', 'default-content');
		await expect(content).toBeVisible();
		await expect(content).toHaveAttribute('data-open', '');
		await expect(page.locator('#default')).toHaveAttribute('data-open', '');
		await expect(page.locator('#default')).not.toHaveAttribute('data-closed');
		await checkA11y(page, '#default');

		await trigger.press('Enter');
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await expect(content).toBeHidden();

		await trigger.press('Space');
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await expect(content).toBeVisible();
	});

	test('slides open and closed between 0 and the measured height [col-6, col-7]', async ({ page }) => {
		await gotoStory(page, 'collapsible-next--animated');
		const trigger = page.locator('#animated-trigger');
		const content = page.locator('#animated-content');
		await expect(content).toBeHidden();

		await trigger.click();
		await expect(content).toHaveAttribute('data-open', '');
		await expect.poll(() => heightOf(content)).toBeGreaterThan(0);
		await expect.poll(() => panelHeight(content)).toBe('auto');
		const open = await heightOf(content);
		expect(open).toBeGreaterThan(60);
		await expect(content).not.toHaveAttribute('data-starting-style');

		await trigger.click();
		await expect(content).toHaveAttribute('data-ending-style', '');
		expect(await panelHeight(content)).toMatch(/px$/);
		await expect.poll(() => heightOf(content)).toBeLessThan(open);
		await expect(content).toBeHidden();
		await expect(content).not.toHaveAttribute('data-ending-style');
	});

	test('turns around from where it is when pressed while closing [col-11]', async ({ page }) => {
		await gotoStory(page, 'collapsible-next--animated');
		const trigger = page.locator('#animated-trigger');
		const content = page.locator('#animated-content');
		await trigger.click();
		await expect.poll(() => panelHeight(content)).toBe('auto');
		const open = await heightOf(content);

		await trigger.click();
		await expect(content).toHaveAttribute('data-ending-style', '');
		await trigger.click();
		await expect(content).toHaveAttribute('data-open', '');
		await expect(content).not.toHaveAttribute('data-ending-style');
		await expect.poll(() => panelHeight(content)).toBe('auto');
		expect(await heightOf(content)).toBe(open);
		await expect(content).toBeVisible();
	});

	test('removes the panel from the DOM while closed [col-47]', async ({ page }) => {
		await gotoStory(page, 'collapsible-next--unmounted');
		const trigger = page.locator('#unmounted-trigger');
		const content = page.locator('#unmounted-content');
		await expect(content).toHaveCount(0);

		await trigger.click();
		await expect(content).toBeVisible();
		await expect(trigger).toHaveAttribute('aria-controls', 'unmounted-content');

		await trigger.click();
		await expect(content).toHaveCount(0);
		await expect(trigger).not.toHaveAttribute('aria-controls');
	});

	test('opens at once when the browser reveals a match inside the closed panel [col-32, col-35, ngcol-29]', async ({
		page,
	}) => {
		await gotoStory(page, 'collapsible-next--hidden-until-found');
		const trigger = page.locator('#found-trigger');
		const content = page.locator('#found-content');
		await expect(content).toHaveAttribute('hidden', 'until-found');
		await expect(content).toHaveAttribute('data-starting-style', '');

		await content.evaluate((element) => {
			element.addEventListener('beforematch', () => {
				element.setAttribute('data-test-starting-style', String(element.hasAttribute('data-starting-style')));
			});
			location.hash = 'found-match';
		});
		await expect(content).toHaveAttribute('data-test-starting-style', 'false');
		expect(await heightOf(content)).toBeGreaterThan(0);

		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await expect(content).toHaveAttribute('data-open', '');
		await expect(content).not.toHaveAttribute('hidden');
		expect(await content.evaluate((element) => getComputedStyle(element).transitionDuration)).toBe('0s');

		await trigger.click();
		await expect(content).toHaveAttribute('data-ending-style', '');
		expect(await content.evaluate((element) => getComputedStyle(element).transitionDuration)).toBe('0.3s');
		await expect(content).toHaveAttribute('hidden', 'until-found');
	});

	test('ignores its trigger while disabled [col-41, col-54]', async ({ page }) => {
		await gotoStory(page, 'collapsible-next--disabled');
		const trigger = page.locator('#disabled-trigger');
		await expect(trigger).toBeDisabled();
		await expect(trigger).toHaveAttribute('data-disabled', '');
		await expect(page.locator('#disabled')).toHaveAttribute('data-disabled', '');
		await trigger.click({ force: true });
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await expect(page.locator('#disabled-content')).toBeHidden();
	});
});
