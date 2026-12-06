import { checkA11y, expect, gotoStory, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
		region: { enabled: false },
	},
};

test.describe('hover-card-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'hover-card-next--default');
	});

	test('opens when the pointer rests on the link, stays open over the card, and closes after leaving [pc-4, pc-5, ngpc-6, ngpc-7]', async ({
		page,
	}) => {
		const card = page.locator('#profile-card');
		await page.locator('#profile-link').hover();
		await expect(card).toBeVisible();
		await checkA11y(page, undefined, a11yRules);

		await page.locator('#card-link').hover();
		await page.waitForTimeout(500);
		await expect(card).toBeVisible();

		await page.mouse.move(5, 5);
		await expect(card).toHaveCount(0);
	});

	test('opens on keyboard focus without taking focus, and closes on Escape [pc-6, ngpc-11, ngpc-18]', async ({
		page,
	}) => {
		const link = page.locator('#profile-link');
		await page.keyboard.press('Tab');
		await expect(link).toBeFocused();
		await expect(page.locator('#profile-card')).toBeVisible();
		await expect(link).toBeFocused();

		await page.keyboard.press('Escape');
		await expect(page.locator('#profile-card')).toHaveCount(0);
		await expect(link).toBeFocused();
	});

	test('the trigger stays a plain link', async ({ page }) => {
		const link = page.locator('#profile-link');
		await expect(link).not.toHaveAttribute('role');
		await expect(link).not.toHaveAttribute('aria-expanded');
		await expect(link).toHaveAttribute('href', '#spartan');
	});
});

test.describe('hover-card-next placement', () => {
	// The card is placed on whole pixels and the link is not, so allow one pixel.
	const near = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1);
	const boxes = async (page: import('@playwright/test').Page, name: string) => {
		const card = page.locator(`#${name}-card`);
		await page.locator(`#${name}-link`).hover();
		await expect(card).toBeVisible();
		await expect(card).not.toHaveAttribute('data-starting-style');
		const link = await page.locator(`#${name}-link`).boundingBox();
		const box = await card.boundingBox();
		if (!link || !box) throw new Error(`No box for ${name}`);
		return { link, card: box };
	};

	test('keeps the gap it was given [pc-114, pc-119]', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--gap');
		const { link, card } = await boxes(page, 'gap');
		near(card.y - (link.y + link.height), 16);
	});

	test('opens on each side of its link', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--sides');
		const top = await boxes(page, 'top');
		near(top.link.y - (top.card.y + top.card.height), 8);
		const right = await boxes(page, 'right');
		near(right.card.x - (right.link.x + right.link.width), 8);
		const bottom = await boxes(page, 'bottom');
		near(bottom.card.y - (bottom.link.y + bottom.link.height), 8);
		const left = await boxes(page, 'left');
		near(left.link.x - (left.card.x + left.card.width), 8);
	});

	test('lines up with the start, the center or the end of its link', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--alignment');
		const start = await boxes(page, 'start');
		near(start.card.x, start.link.x);
		const center = await boxes(page, 'center');
		near(center.card.x + center.card.width / 2, center.link.x + center.link.width / 2);
		const end = await boxes(page, 'end');
		near(end.card.x + end.card.width, end.link.x + end.link.width);
	});

	test('opens at once with no delay and waits when the delay is long [pc-14, ngpc-39]', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--delays');
		await page.locator('#slow-link').hover();
		await page.waitForTimeout(500);
		await expect(page.locator('#slow-card')).toHaveCount(0);
		await expect(page.locator('#slow-card')).toBeVisible();

		await page.locator('#instant-link').hover();
		await expect(page.locator('#instant-card')).toBeVisible({ timeout: 300 });
		await page.mouse.move(5, 5);
		await expect(page.locator('#instant-card')).toHaveCount(0, { timeout: 500 });
	});
});
