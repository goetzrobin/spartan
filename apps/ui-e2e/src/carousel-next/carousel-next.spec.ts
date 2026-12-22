import type { Locator, Page } from '@playwright/test';
import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const A11Y = { rules: { 'page-has-heading-one': { enabled: false }, 'landmark-one-main': { enabled: false } } };

/**
 * The 1-based slide whose card sits at the leading edge of the viewport. The card, not the item: the
 * item's padding and the content's negative margin offset the item by the gap.
 */
function slideInView(page: Page, id: string): Promise<number> {
	return page.locator(`#${id}`).evaluate((root) => {
		const viewport = root.firstElementChild;
		if (viewport === null) return 0;
		const box = viewport.getBoundingClientRect();
		const rtl = getComputedStyle(root).direction === 'rtl';
		const items = Array.from(root.querySelectorAll('[data-slot="carousel-item"]'));
		const index = items.findIndex((item) => {
			const rect = (item.firstElementChild ?? item).getBoundingClientRect();
			const offset = rtl ? box.right - rect.right : rect.left - box.left;
			return Math.abs(offset) < 1;
		});
		return index + 1;
	});
}

/**
 * How far the card of a 1-based slide sits from the leading edge of the viewport, in the 0.01px steps
 * Embla writes its transform in.
 */
function leadingEdgeOffset(page: Page, id: string, slide: number): Promise<number> {
	return page.locator(`#${id}`).evaluate((root, index) => {
		const viewport = root.firstElementChild;
		const item = root.querySelectorAll('[data-slot="carousel-item"]')[index];
		if (viewport === null || item === undefined) return Number.NaN;
		const box = viewport.getBoundingClientRect();
		const rect = (item.firstElementChild ?? item).getBoundingClientRect();
		const rtl = getComputedStyle(root).direction === 'rtl';
		return Math.abs(Math.round((rtl ? box.right - rect.right : rect.left - box.left) * 100)) / 100;
	}, slide - 1);
}

/**
 * Waits until the scroll has come to rest with the slide on the leading edge. Embla moves the slides
 * from script, a new transform every frame, and spends its last twenty or so frames on the final 0.1px.
 * `slideInView` accepts the slide from 1px away and `settle` only knows Web Animations, so without this
 * the final screenshot is taken somewhere in that tail and differs from run to run.
 */
async function restsOn(page: Page, id: string, slide: number): Promise<void> {
	await expect.poll(() => leadingEdgeOffset(page, id, slide)).toBe(0);
}

/** How far the first card sits from the top of the viewport, in pixels. */
function firstCardTop(page: Page, id: string): Promise<number> {
	return page.locator(`#${id}`).evaluate((root) => {
		const viewport = root.firstElementChild;
		const card = root.querySelector('[data-slot="carousel-item"] > *');
		if (viewport === null || card === null) return Number.NaN;
		return card.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
	});
}

/** Drags from the middle of the carousel's viewport, which stays in place while the slides move. */
async function drag(page: Page, target: Locator, dx: number, dy: number): Promise<void> {
	const box = await target.boundingBox();
	if (box === null) throw new Error('The carousel has no box. The story did not render it. Fix: check the story id.');
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	for (let step = 1; step <= 10; step++) await page.mouse.move(x + (dx * step) / 10, y + (dy * step) / 10);
	await page.mouse.up();
	// A mouse drag across a slide selects its text, as in any page: neither Embla nor the carousel stops
	// that. Which characters end up selected depends on how far the slides had followed the pointer at
	// each move, so it differs from run to run. These tests are about the scroll, so the selection goes.
	await page.evaluate(() => getSelection()?.removeAllRanges());
}

test.describe('carousel-next', () => {
	for (const story of ['default', 'orientation', 'loop', 'rtl']) {
		test(`has no accessibility violations: ${story}`, async ({ page }) => {
			await gotoStory(page, `carousel-next--${story}`);
			await checkA11y(page, STORY_ROOT, A11Y);
		});
	}

	test('should have correct aria attributes on the root element [old-car-3] [car-1]', async ({ page }) => {
		await gotoStory(page, 'carousel-next--default');
		const carousel = page.locator('hlm-carousel');
		await expect(carousel).toHaveAttribute('role', 'region');
		await expect(carousel).toHaveAttribute('aria-roledescription', 'carousel');
	});

	test('should have correct aria attributes on the item elements [old-car-4] [car-2]', async ({ page }) => {
		await gotoStory(page, 'carousel-next--default');
		const items = page.locator('[data-slot="carousel-item"]');
		await expect(items).toHaveCount(5);
		await expect(items.first()).toHaveAttribute('role', 'group');
		await expect(items.first()).toHaveAttribute('aria-roledescription', 'slide');
	});

	test('scrolls with the buttons and disables each at its end [car-5] [car-11]', async ({ page }) => {
		await gotoStory(page, 'carousel-next--default');
		const previous = page.getByRole('button', { name: 'Previous slide' });
		const next = page.getByRole('button', { name: 'Next slide' });
		await expect(previous).toBeDisabled();
		await expect(next).toBeEnabled();
		for (let slide = 2; slide <= 5; slide++) {
			await next.click();
			await expect.poll(() => slideInView(page, 'default')).toBe(slide);
		}
		await expect(next).toBeDisabled();
		await expect(previous).toBeEnabled();
		await previous.click();
		await expect.poll(() => slideInView(page, 'default')).toBe(4);
		await expect(next).toBeEnabled();
		await restsOn(page, 'default', 4);
	});

	test('scrolls with ArrowRight and ArrowLeft from inside the carousel [car-4]', async ({ page }) => {
		await gotoStory(page, 'carousel-next--default');
		await page.getByRole('button', { name: 'Next slide' }).focus();
		await page.keyboard.press('ArrowRight');
		await expect.poll(() => slideInView(page, 'default')).toBe(2);
		await page.keyboard.press('ArrowRight');
		await expect.poll(() => slideInView(page, 'default')).toBe(3);
		await page.keyboard.press('ArrowLeft');
		await expect.poll(() => slideInView(page, 'default')).toBe(2);
		await restsOn(page, 'default', 2);
	});

	test('scrolls to the next slide when the slides are dragged with the pointer [car-14]', async ({ page }) => {
		await gotoStory(page, 'carousel-next--default');
		const viewport = page.locator('#default > div');
		await drag(page, viewport, -200, 0);
		await expect.poll(() => slideInView(page, 'default')).toBe(2);
		await expect(page.getByRole('button', { name: 'Previous slide' })).toBeEnabled();
		await drag(page, viewport, 200, 0);
		await expect.poll(() => slideInView(page, 'default')).toBe(1);
		await expect(page.getByRole('button', { name: 'Previous slide' })).toBeDisabled();
		await restsOn(page, 'default', 1);
	});

	test('scrolls and drags on the y axis when vertical [car-6] [car-14]', async ({ page }) => {
		await gotoStory(page, 'carousel-next--orientation');
		const start = await firstCardTop(page, 'vertical');
		await page.getByRole('button', { name: 'Next slide' }).click();
		await expect.poll(() => firstCardTop(page, 'vertical')).toBeLessThan(start - 50);
		await expect(page.getByRole('button', { name: 'Previous slide' })).toBeEnabled();
		await drag(page, page.locator('#vertical > div'), 0, 120);
		await expect.poll(async () => Math.abs((await firstCardTop(page, 'vertical')) - start)).toBeLessThan(1);
		await expect(page.getByRole('button', { name: 'Previous slide' })).toBeDisabled();
		// At rest the first card is back where it started, to the 0.01px Embla writes (see `restsOn`).
		await expect.poll(async () => Math.abs(Math.round(((await firstCardTop(page, 'vertical')) - start) * 100))).toBe(0);
	});

	test('wraps around with opts loop and counts the slides [car-7] [car-8]', async ({ page }) => {
		await gotoStory(page, 'carousel-next--loop');
		const previous = page.getByRole('button', { name: 'Previous slide' });
		await expect(previous).toBeEnabled();
		await expect(page.locator('#loop [data-slot="carousel-slide-display"]')).toContainText('Slide 1 of 3 is displayed');
		await previous.click();
		await expect(page.locator('#loop [data-slot="carousel-slide-display"]')).toContainText('Slide 3 of 3 is displayed');
		await restsOn(page, 'loop', 3);
	});

	test('scrolls right to left inside dir="rtl" [old-car-2] [car-3] [car-14]', async ({ page }) => {
		await gotoStory(page, 'carousel-next--rtl');
		await page.getByRole('button', { name: 'Next slide' }).click();
		await expect.poll(() => slideInView(page, 'rtl')).toBe(2);
		await drag(page, page.locator('#rtl > div'), -200, 0);
		await expect.poll(() => slideInView(page, 'rtl')).toBe(1);
		await restsOn(page, 'rtl', 1);
	});
});
