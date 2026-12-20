import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const PAGE_RULES = {
	'page-has-heading-one': { enabled: false },
	'landmark-one-main': { enabled: false },
};

test.describe('scroll-area-next', () => {
	test('scrolls a vertical list by dragging its thumb with the mouse', async ({ page }) => {
		await gotoStory(page, 'scroll-area-next--default');
		await checkA11y(page, STORY_ROOT, { rules: PAGE_RULES });

		const area = page.locator('#tags');
		const viewport = area.locator('[data-slot="scroll-area-viewport"]');
		const scrollbar = area.locator('[data-slot="scroll-area-scrollbar"][data-orientation="vertical"]');
		const thumb = scrollbar.locator('[data-slot="scroll-area-thumb"]');
		await expect(area).toHaveAttribute('data-has-overflow-y', '');
		await expect(scrollbar).toBeVisible();

		const track = await scrollbar.boundingBox();
		const box = await thumb.boundingBox();
		expect(track?.width).toBe(10);
		expect(box && track ? box.height < track.height : false).toBe(true);
		if (box === null) throw new Error('the thumb has no box');

		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
		await page.mouse.down();
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 60, { steps: 5 });
		await page.mouse.up();
		await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
		await expect(area).toHaveAttribute('data-overflow-y-start', '');
	});

	test('shows only the horizontal scrollbar for a row that overflows sideways', async ({ page }) => {
		await gotoStory(page, 'scroll-area-next--horizontal');
		await checkA11y(page, STORY_ROOT, { rules: PAGE_RULES });

		const area = page.locator('#cards');
		await expect(area).toHaveAttribute('data-has-overflow-x', '');
		await expect(area).not.toHaveAttribute('data-has-overflow-y');
		await expect(area.locator('[data-slot="scroll-area-scrollbar"][data-orientation="horizontal"]')).toBeVisible();
		await expect(area.locator('[data-slot="scroll-area-scrollbar"][data-orientation="vertical"]')).toBeHidden();
	});
});
