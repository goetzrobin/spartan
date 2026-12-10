import type { Page } from '@playwright/test';
import { checkA11y, expect, gotoStory, moveMouseTo, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
		region: { enabled: false },
	},
};

interface Offsets {
	below: number;
	beside: number;
	start: number;
	end: number;
}

function offsets(page: Page, trigger: string): Promise<Offsets> {
	return page.evaluate((selector) => {
		const popup = document.querySelector('#popup')?.getBoundingClientRect();
		const anchor = document.querySelector(selector)?.getBoundingClientRect();
		if (popup === undefined || anchor === undefined) return { below: NaN, beside: NaN, start: NaN, end: NaN };
		const aligned = (distance: number): number => (Math.abs(distance) < 1 ? 0 : Math.round(distance));
		return {
			below: Math.round(popup.top - anchor.bottom),
			beside: Math.round(popup.left - anchor.right),
			start: aligned(popup.left - anchor.left),
			end: aligned(popup.right - anchor.right),
		};
	}, trigger);
}

test.describe('navigation-menu-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'navigation-menu-next--default');
	});

	test('is a navigation landmark with button triggers and no menu roles, and passes the accessibility check closed and open [nav-19, old-nav-22]', async ({
		page,
	}) => {
		const nav = page.locator('#nav');
		await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(1);
		await expect(nav).not.toHaveAttribute('aria-orientation');
		await expect(page.locator('#list')).not.toHaveAttribute('role');
		for (const id of ['#products', '#docs']) {
			await expect(page.locator(id)).not.toHaveAttribute('role');
			await expect(page.locator(id)).toHaveAttribute('aria-expanded', 'false');
		}
		await expect(page.locator('#pricing')).toHaveAttribute('aria-current', 'page');
		await checkA11y(page, undefined, a11yRules);

		await page.locator('#products').click();
		await expect(page.locator('#popup')).toBeVisible();
		await expect(page.locator('#popup')).not.toHaveAttribute('data-starting-style');
		await expect(page.locator('#products')).toHaveAttribute('aria-expanded', 'true');
		await expect(page.locator('#products')).toHaveAttribute('aria-controls', 'popup');
		await expect(page.locator('#popup')).toHaveCSS('opacity', '1');
		await checkA11y(page, undefined, a11yRules);
	});

	test('opens on click below its trigger, switches on a click on another trigger, and closes on a second click [nav-28, nav-36, old-nav-30]', async ({
		page,
	}) => {
		await page.locator('#products').click();
		const popup = page.locator('#popup');
		await expect(popup).toBeVisible();
		await expect(popup).toHaveAttribute('data-side', 'bottom');
		await expect(page.locator('#analytics')).toBeVisible();
		await expect.poll(() => offsets(page, '#products')).toMatchObject({ below: 6, start: 0 });

		await page.locator('#docs').click();
		await expect(page.locator('#guide')).toBeVisible();
		await expect(page.locator('#analytics')).toHaveCount(0);
		await expect(popup).toHaveAttribute('data-activation-direction', 'right');
		await expect(page.locator('#products')).toHaveAttribute('aria-expanded', 'false');

		await page.locator('#docs').click();
		await expect(popup).toHaveCount(0);
	});

	test('opens on hover, switches when another trigger is hovered, stays open over the popup and closes when the pointer leaves [nav-21]', async ({
		page,
	}) => {
		await moveMouseTo(page, '#products');
		await expect(page.locator('#analytics')).toBeVisible();
		await expect(page.locator('#before')).not.toBeFocused();
		await moveMouseTo(page, '#docs');
		await expect(page.locator('#guide')).toBeVisible();
		await expect(page.locator('#analytics')).toHaveCount(0);
		await moveMouseTo(page, '#guide');
		await page.waitForTimeout(300);
		await expect(page.locator('#popup')).toBeVisible();
		await moveMouseTo(page, '#after');
		await expect(page.locator('#popup')).toHaveCount(0);
	});

	test('the arrow keys move along the list without wrapping, Enter opens with focus on the trigger, ArrowDown moves it inside, Escape returns it to the trigger [nav-38]', async ({
		page,
	}) => {
		await page.locator('#before').focus();
		await page.keyboard.press('Tab');
		await expect(page.locator('#products')).toBeFocused();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#products')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#docs')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#pricing')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#pricing')).toBeFocused();
		await page.keyboard.press('Home');
		await expect(page.locator('#products')).toBeFocused();
		await expect(page.locator('#popup')).toHaveCount(0);

		await page.keyboard.press('Enter');
		await expect(page.locator('#popup')).toBeVisible();
		await expect(page.locator('#products')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#analytics')).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(page.locator('#popup')).toHaveCount(0);
		await expect(page.locator('#products')).toBeFocused();

		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#analytics')).toBeVisible();
	});

	test('Tab goes from the open trigger through the links, past the last one to the next trigger with the menu open, and closes it once focus leaves the menu [nav-69, nav-70, old-nav-24, old-nav-25, old-nav-26]', async ({
		page,
	}) => {
		await page.locator('#products').click();
		await expect(page.locator('#popup')).toBeVisible();
		await page.locator('#products').focus();
		for (const id of ['#analytics', '#automation', '#reports']) {
			await page.keyboard.press('Tab');
			await expect(page.locator(id)).toBeFocused();
		}
		await page.keyboard.press('Tab');
		await expect(page.locator('#docs')).toBeFocused();
		await expect(page.locator('#popup')).toBeVisible();
		await page.keyboard.press('Tab');
		await expect(page.locator('#pricing')).toBeFocused();
		await expect(page.locator('#popup')).toHaveCount(0);
	});

	test('a link with closeOnClick closes the menu, another link keeps it open, and a press outside closes it [nav-9, nav-10]', async ({
		page,
	}) => {
		await page.locator('#products').click();
		await page.locator('#analytics').click();
		await expect(page.locator('#popup')).toBeVisible();
		await page.locator('#reports').click();
		await expect(page.locator('#popup')).toHaveCount(0);

		await page.locator('#docs').click();
		await expect(page.locator('#popup')).toBeVisible();
		await page.mouse.click(10, 10);
		await expect(page.locator('#popup')).toHaveCount(0);
	});
});

test.describe('navigation-menu-next variants', () => {
	test('a disabled trigger opens nothing and is skipped by the arrow keys [nav-56, nav-57]', async ({ page }) => {
		await gotoStory(page, 'navigation-menu-next--disabled-trigger');
		await expect(page.locator('#disabled')).toBeDisabled();
		await expect(page.locator('#disabled')).toHaveAttribute('data-disabled', '');
		await page.locator('#disabled').hover({ force: true });
		await page.waitForTimeout(300);
		await expect(page.locator('#popup')).toHaveCount(0);
		await page.locator('#disabled').click({ force: true });
		await expect(page.locator('#popup')).toHaveCount(0);
		await page.locator('#docs').focus();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#products')).toBeFocused();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#products')).toBeFocused();
		await checkA11y(page, undefined, a11yRules);
	});

	test('a vertical list moves with ArrowDown and ArrowUp and opens its content to the right with ArrowRight', async ({
		page,
	}) => {
		await gotoStory(page, 'navigation-menu-next--vertical');
		await expect(page.locator('#nav')).toHaveAttribute('data-orientation', 'vertical');
		await page.locator('#products').focus();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#docs')).toBeFocused();
		await expect(page.locator('#popup')).toHaveCount(0);
		await page.keyboard.press('ArrowUp');
		await expect(page.locator('#products')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		const popup = page.locator('#popup');
		await expect(popup).toBeVisible();
		await expect(popup).toHaveAttribute('data-side', 'right');
		// The popup is placed on whole pixels and the trigger edge is not, so a gap of 6 can read as 5 or 7.
		await expect.poll(async () => Math.abs((await offsets(page, '#products')).beside - 6)).toBeLessThanOrEqual(1);
		await expect(popup).toHaveCSS('opacity', '1');
		await checkA11y(page, undefined, a11yRules);
	});

	test('in a right-to-left page ArrowLeft moves to the next trigger and the popup lines up with the right edge of its trigger', async ({
		page,
	}) => {
		await gotoStory(page, 'navigation-menu-next--right-to-left');
		await page.locator('#products').focus();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#docs')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#products')).toBeFocused();
		await page.keyboard.press('Enter');
		const popup = page.locator('#popup');
		await expect(popup).toBeVisible();
		await expect.poll(async () => Math.abs((await offsets(page, '#products')).end)).toBe(0);
		await expect(popup).toHaveCSS('opacity', '1');
		await checkA11y(page, undefined, a11yRules);
	});
});
