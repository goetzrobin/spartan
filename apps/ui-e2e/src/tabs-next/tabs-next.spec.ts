import type { Page } from '@playwright/test';
import { expect, gotoStory, test } from '../support';

async function verifyTabsSetup(page: Page, orientation: 'horizontal' | 'vertical', count: number): Promise<void> {
	const list = page.getByRole('tablist');
	await expect(list).not.toHaveCount(0);
	await expect(list).toHaveAttribute('aria-label');
	await expect(list).toHaveAttribute('data-orientation', orientation);
	if (orientation === 'vertical') await expect(list).toHaveAttribute('aria-orientation', 'vertical');
	else await expect(list).not.toHaveAttribute('aria-orientation');
	await expect(page.getByRole('tab')).toHaveCount(count);
}

async function expectPanelOf(page: Page, name: RegExp): Promise<void> {
	const tab = page.getByRole('tab', { name });
	const panel = page.getByRole('tabpanel');
	await expect(tab).toHaveAttribute('aria-selected', 'true');
	const tabId = await tab.getAttribute('id');
	expect(tabId).toBeTruthy();
	await expect(panel).toHaveAttribute('aria-labelledby', tabId ?? '');
	const panelId = await panel.getAttribute('id');
	await expect(tab).toHaveAttribute('aria-controls', panelId ?? '');
	await expect(panel).toHaveAttribute('tabindex', '0');
}

async function clicks(page: Page): Promise<void> {
	await page.getByRole('tab', { name: /password/i }).click();
	await expectPanelOf(page, /password/i);
	await expect(page.getByRole('tab', { name: /account/i })).toHaveAttribute('aria-selected', 'false');
	await page.getByRole('tab', { name: /account/i }).click();
	await expectPanelOf(page, /account/i);
	await expect(page.getByRole('tab', { name: /password/i })).toHaveAttribute('aria-selected', 'false');
}

async function arrows(page: Page, next: string, previous: string, idle: readonly [string, string]): Promise<void> {
	await page.keyboard.press('Tab');
	await page.keyboard.press(next);
	await expectPanelOf(page, /password/i);
	await page.keyboard.press(previous);
	await expectPanelOf(page, /account/i);
	await page.keyboard.press(idle[0]);
	await expectPanelOf(page, /account/i);
	await page.keyboard.press(idle[1]);
	await expectPanelOf(page, /account/i);
}

async function focusOnly(page: Page, next: string, previous: string, idle: readonly [string, string]): Promise<void> {
	await page.keyboard.press('Tab');
	await page.keyboard.press(next);
	await expect(page.getByRole('tab', { name: /password/i })).toBeFocused();
	await expectPanelOf(page, /account/i);
	await page.keyboard.press('Enter');
	await expectPanelOf(page, /password/i);
	await page.keyboard.press(previous);
	await expect(page.getByRole('tab', { name: /account/i })).toBeFocused();
	await expectPanelOf(page, /password/i);
	await page.keyboard.press('Space');
	await expectPanelOf(page, /account/i);
	await page.keyboard.press(idle[0]);
	await page.keyboard.press(idle[1]);
	await expect(page.getByRole('tab', { name: /account/i })).toBeFocused();
	await expectPanelOf(page, /account/i);
}

test.describe('tabs-next--brn-only', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'tabs-next--brn-only');
	});

	test('click interactions should render with first tab selected and change to second tab when second tab is clicked [old-tab-34]', async ({
		page,
	}) => {
		await verifyTabsSetup(page, 'horizontal', 2);
		await expectPanelOf(page, /account/i);
		await clicks(page);
	});

	test('the arrow keys move focus without selecting, Enter and Space select, and Tab moves into the content [ng-tab-7]', async ({
		page,
	}) => {
		await verifyTabsSetup(page, 'horizontal', 2);
		await focusOnly(page, 'ArrowRight', 'ArrowLeft', ['ArrowUp', 'ArrowDown']);
		await page.keyboard.press('Tab');
		await expect(page.getByRole('tabpanel')).toBeFocused();
	});
});

test.describe('tabs-next--default', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'tabs-next--default');
	});

	test('click interactions should render with first tab selected and change to second tab when second tab is clicked [old-tab-36]', async ({
		page,
	}) => {
		await verifyTabsSetup(page, 'horizontal', 2);
		await clicks(page);
	});

	test('tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused and confirmed with enter with arrow right, return to first tab with arrow left and do nothing on arrow up or down [old-tab-37]', async ({
		page,
	}) => {
		await verifyTabsSetup(page, 'horizontal', 2);
		await page.keyboard.press('Tab');
		await page.keyboard.press('ArrowRight');
		await expect(page.getByRole('heading', { name: /password/i })).toHaveCount(0);
		await page.keyboard.press('Enter');
		await expectPanelOf(page, /password/i);
		await expect(page.getByRole('heading', { name: /password/i })).not.toHaveCount(0);

		await page.keyboard.press('ArrowLeft');
		await page.keyboard.press('Enter');
		await expectPanelOf(page, /account/i);

		await page.keyboard.press('ArrowUp');
		await page.keyboard.press('Enter');
		await expectPanelOf(page, /account/i);
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('Enter');
		await expectPanelOf(page, /account/i);

		await page.keyboard.press('End');
		await expect(page.getByRole('heading', { name: /password/i })).toHaveCount(0);
		await page.keyboard.press('Space');
		await expectPanelOf(page, /password/i);

		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('Enter');
		await expectPanelOf(page, /account/i);
	});

	test('click interactions should render with first tab selected and change to second tab when second tab is clicked [old-tab-38]', async ({
		page,
	}) => {
		await verifyTabsSetup(page, 'horizontal', 2);
		await expectPanelOf(page, /account/i);
		await expect(page.getByRole('heading', { name: /account/i })).not.toHaveCount(0);
		await clicks(page);
	});
});

test.describe('tabs-next--automatic', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'tabs-next--automatic');
	});

	test('tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused with arrow right, return to first tab with arrow left and do nothing on arrow up or down [old-tab-39]', async ({
		page,
	}) => {
		await verifyTabsSetup(page, 'horizontal', 2);
		await arrows(page, 'ArrowRight', 'ArrowLeft', ['ArrowUp', 'ArrowDown']);
		await page.keyboard.press('End');
		await expectPanelOf(page, /password/i);
		await page.keyboard.press('ArrowRight');
		await expectPanelOf(page, /account/i);
		await page.keyboard.press('Tab');
		await expect(page.getByRole('tabpanel')).toBeFocused();
		await page.keyboard.press('Shift+Tab');
		await expect(page.getByRole('tab', { name: /account/i })).toBeFocused();
	});
});

test.describe('tabs-next--disabled', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'tabs-next--disabled');
	});

	test('click interactions should render with first tab selected and change to second tab when second tab is clicked [old-tab-40]', async ({
		page,
	}) => {
		await verifyTabsSetup(page, 'horizontal', 2);
		await page.getByRole('switch').click();
		await page.getByRole('tab', { name: /password/i }).click();
		await expect(page.getByRole('tab', { name: /password/i })).toHaveAttribute('aria-selected', 'true');
		await expect(page.getByRole('tab', { name: /account/i })).toHaveAttribute('aria-selected', 'false');
		await page.getByRole('tab', { name: /account/i }).click();
		await expect(page.getByRole('tab', { name: /account/i })).toHaveAttribute('aria-selected', 'true');
		await expect(page.getByRole('tab', { name: /password/i })).toHaveAttribute('aria-selected', 'false');
	});

	test('should default to disabled with aria tags [old-tab-41]', async ({ page }) => {
		await verifyTabsSetup(page, 'horizontal', 2);
		for (const name of [/account/i, /password/i]) {
			await expect(page.getByRole('tab', { name })).toBeDisabled();
			await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-disabled', 'true');
			await expect(page.getByRole('tab', { name })).toHaveAttribute('data-disabled', '');
			await expect(page.getByRole('tab', { name })).not.toHaveAttribute('disabled');
		}
		await page.getByRole('tab', { name: /password/i }).click({ force: true });
		await expect(page.getByRole('tab', { name: /password/i })).toHaveAttribute('aria-selected', 'false');
	});

	test('should toggle to active with no disabled attributes or classes [old-tab-42, ng-tab-8]', async ({ page }) => {
		await verifyTabsSetup(page, 'horizontal', 2);
		await page.getByRole('switch').click();
		for (const name of [/account/i, /password/i]) {
			await expect(page.getByRole('tab', { name })).not.toBeDisabled();
			await expect(page.getByRole('tab', { name })).not.toHaveAttribute('aria-disabled');
			await expect(page.getByRole('tab', { name })).not.toHaveAttribute('data-disabled');
		}
		await page.getByRole('tab', { name: /password/i }).click();
		await expect(page.getByRole('tab', { name: /password/i })).toHaveAttribute('aria-selected', 'true');
		await expect(page.getByRole('tab', { name: /account/i })).toHaveAttribute('aria-selected', 'false');
	});
});

test.describe('tabs-next--vertical', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'tabs-next--vertical');
	});

	test('click interactions should render with first tab selected and change to second tab when second tab is clicked [old-tab-43]', async ({
		page,
	}) => {
		await verifyTabsSetup(page, 'vertical', 3);
		await expectPanelOf(page, /account/i);
		await clicks(page);
	});

	test('the arrow keys and End move focus without selecting when vertical, and Enter selects', async ({ page }) => {
		await verifyTabsSetup(page, 'vertical', 3);
		await focusOnly(page, 'ArrowDown', 'ArrowUp', ['ArrowLeft', 'ArrowRight']);
		await page.keyboard.press('End');
		await expect(page.getByRole('tab', { name: /danger/i })).toBeFocused();
		await expect(page.getByRole('tab', { name: /danger/i })).toHaveAttribute('aria-selected', 'false');
		await page.keyboard.press('Enter');
		await expect(page.getByRole('tab', { name: /danger/i })).toHaveAttribute('aria-selected', 'true');
		await page.keyboard.press('ArrowDown');
		await expect(page.getByRole('tab', { name: /account/i })).toBeFocused();
		await expectPanelOf(page, /danger/i);
	});
});

test.describe('tabs-next, new parts', () => {
	test('the indicator follows the selected tab', async ({ page }) => {
		await gotoStory(page, 'tabs-next--indicator');
		const indicator = page.locator('[data-slot="tabs-indicator"]');
		await expect(indicator).toBeVisible();
		const first = await indicator.boundingBox();
		const tab = await page.getByRole('tab', { name: /overview/i }).boundingBox();
		expect(Math.abs((first?.x ?? 0) - (tab?.x ?? -100))).toBeLessThan(2);
		expect(Math.abs((first?.width ?? 0) - (tab?.width ?? -100))).toBeLessThan(2);

		await page.getByRole('tab', { name: /projects/i }).click();
		const target = await page.getByRole('tab', { name: /projects/i }).boundingBox();
		await expect
			.poll(async () => Math.abs(((await indicator.boundingBox())?.x ?? 0) - (target?.x ?? -100)))
			.toBeLessThan(2);
		await expect(indicator).toHaveAttribute('data-activation-direction', 'right');
	});

	test('a panel in a presence template is in the DOM only while its tab is selected', async ({ page }) => {
		await gotoStory(page, 'tabs-next--unmounted');
		await expect(page.locator('#account-panel')).toBeVisible();
		await expect(page.locator('#password-panel')).toHaveCount(0);
		await expect(page.getByRole('tab', { name: /password/i })).not.toHaveAttribute('aria-controls');

		await page.getByRole('tab', { name: /password/i }).click();
		await expect(page.locator('#password-panel')).toBeVisible();
		await expect(page.locator('#account-panel')).toHaveCount(0);
		await expect(page.getByRole('tab', { name: /password/i })).toHaveAttribute('aria-controls', 'password-panel');
	});

	test('the paginated list scrolls with its buttons and brings the focused tab into view', async ({ page }) => {
		await gotoStory(page, 'tabs-next--paginated');
		const next = page.locator('[data-pagination="next"]');
		const previous = page.locator('[data-pagination="previous"]');
		await expect(next).toBeVisible();
		await expect(previous).toBeDisabled();
		await next.click();
		await expect(previous).toBeEnabled();
		await previous.click();
		await expect(previous).toBeDisabled();

		await page.getByRole('tab', { name: 'Tab 1', exact: true }).focus();
		await page.keyboard.press('End');
		await expect(page.getByRole('tab', { name: 'Tab 20' })).toBeInViewport();
		await expect(page.getByRole('tab', { name: 'Tab 20' })).toBeFocused();
		await expect(page.getByRole('tab', { name: 'Tab 20' })).toHaveAttribute('aria-selected', 'false');
		await page.keyboard.press('Enter');
		await expect(page.getByRole('tab', { name: 'Tab 20' })).toHaveAttribute('aria-selected', 'true');
		await expect(previous).toBeEnabled();
		await next.click();
		await expect(next).toBeDisabled();
	});
});
