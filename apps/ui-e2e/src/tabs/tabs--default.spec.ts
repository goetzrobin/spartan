import type { Page } from '@playwright/test';
import { expect, gotoStory, test } from '../support';

test.describe('tabs--default', () => {
	const verifyTabsSetup = async (page: Page) => {
		await expect(page.getByRole('tablist')).not.toHaveCount(0);
		await expect(page.getByRole('tablist')).toHaveAttribute('aria-label');
		await expect(page.getByRole('tablist')).toHaveAttribute('data-orientation', 'horizontal');
		await expect(page.getByRole('tablist')).toHaveAttribute('aria-orientation', 'horizontal');
		await expect(page.getByRole('tab')).toHaveCount(2);
		await expect(page.getByRole('tab', { name: /account/i })).toHaveAttribute(
			'aria-controls',
			'brn-tabs-content-account',
		);
		await expect(page.getByRole('tab', { name: /password/i })).toHaveAttribute(
			'aria-controls',
			'brn-tabs-content-password',
		);
		await expect(page.getByRole('tabpanel')).not.toHaveCount(0);
	};

	test.describe('default', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'tabs--default');
		});

		test('click interactions should render with first tab selected and change to second tab when second tab is clicked [tab-33, tab-42, tab-55, tab-56, tab-60, tab-98, ngtab-1, ngtab-3, ngtab-5, ngtab-7, ngtab-14, ngtab-15, ngtab-16, ngtab-17, ngtab-19, ngtab-21, ngtab-26, ngtab-27, ngtab-28, ngtab-29, ngtab-30, ngtab-31, ngtab-44]', async ({
			page,
		}) => {
			await verifyTabsSetup(page);

			await page.getByRole('tab', { name: /password/i }).click();

			await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'brn-tabs-label-password');
			await expect(page.getByRole('tabpanel')).toHaveAttribute('tabindex', '0');
			await expect(page.getByRole('tab', { name: /password/i })).toHaveAttribute('aria-selected', 'true');
			await expect(page.getByRole('tab', { name: /account/i })).toHaveAttribute('aria-selected', 'false');
			await expect(page.getByRole('heading', { name: /password/i })).not.toHaveCount(0);

			await page.getByRole('tab', { name: /account/i }).click();

			await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'brn-tabs-label-account');
			await expect(page.getByRole('tabpanel')).toHaveAttribute('tabindex', '0');
			await expect(page.getByRole('tab', { name: /account/i })).toHaveAttribute('aria-selected', 'true');
			await expect(page.getByRole('tab', { name: /password/i })).toHaveAttribute('aria-selected', 'false');
			await expect(page.getByRole('heading', { name: /account/i })).not.toHaveCount(0);
		});

		test('tab and arrow interactions should render with first tab selected and change to second tab when second tab is focused with arrow right, return to first tab with arrow left and do nothing on arrow up or down [tab-54, tab-104, tab-109, tab-110, tab-117, ngtab-6, ngtab-33, ngtab-34, ngtab-37, ngtab-39, ngtab-40, ngtab-42, ngtab-47, ng-tab-7]', async ({
			page,
		}) => {
			await verifyTabsSetup(page);

			await page.keyboard.press('Tab');
			await page.keyboard.press('ArrowRight');
			await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'brn-tabs-label-password');
			await expect(page.getByRole('tabpanel')).toHaveAttribute('tabindex', '0');
			await expect(page.getByRole('heading', { name: /password/i })).not.toHaveCount(0);

			await page.keyboard.press('ArrowLeft');
			await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'brn-tabs-label-account');
			await expect(page.getByRole('tabpanel')).toHaveAttribute('tabindex', '0');
			await expect(page.getByRole('heading', { name: /account/i })).not.toHaveCount(0);

			await page.keyboard.press('ArrowUp');
			await expect(page.getByRole('heading', { name: /account/i })).not.toHaveCount(0);

			await page.keyboard.press('ArrowDown');
			await expect(page.getByRole('heading', { name: /account/i })).not.toHaveCount(0);

			await page.keyboard.press('End');
			await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'brn-tabs-label-password');
			await expect(page.getByRole('tabpanel')).toHaveAttribute('tabindex', '0');
			await expect(page.getByRole('heading', { name: /password/i })).not.toHaveCount(0);

			await page.keyboard.press('ArrowRight');
			await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'brn-tabs-label-account');
			await expect(page.getByRole('tabpanel')).toHaveAttribute('tabindex', '0');
			await expect(page.getByRole('heading', { name: /account/i })).not.toHaveCount(0);

			await page.keyboard.press('Tab');
			await expect(page.getByRole('tabpanel')).toBeFocused();
			await page.keyboard.press('Shift+Tab');
			await expect(page.getByRole('tab', { name: /account/i })).toBeFocused();
		});
	});
});
