import { checkA11y, expect, gotoStory, test } from '../support';
import { measureOpening } from '../support/pointer-timing';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
		region: { enabled: false },
	},
};

const sides = ['top', 'right', 'bottom', 'left'] as const;

test.describe('tooltip-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'tooltip-next--default');
	});

	for (const side of sides) {
		test(`opens on the ${side} with its arrow pointing at the trigger [tt-4, tt-102, tt-107, tt-174, ngtt-1, ngtt-4, ngtt-14]`, async ({
			page,
		}) => {
			const trigger = page.locator(`#${side}-trigger`);
			const tooltip = page.locator(`#${side}-tooltip`);
			await trigger.hover();
			await expect(tooltip).toBeVisible();
			await expect(tooltip).toHaveAttribute('data-side', side);
			await expect(tooltip).toHaveRole('tooltip');
			await expect(trigger).toHaveAttribute('aria-describedby', `${side}-tooltip`);
			await expect.poll(() => tooltip.evaluate((element) => element.getAnimations().length)).toBe(0);

			const arrow = await tooltip.locator('hlm-tooltip-arrow').boundingBox();
			const target = await trigger.boundingBox();
			const bubble = await tooltip.boundingBox();
			if (arrow === null || target === null || bubble === null) throw new Error('nothing to measure');
			expect(arrow.width).toBeGreaterThan(8);
			const arrowMiddle = { x: arrow.x + arrow.width / 2, y: arrow.y + arrow.height / 2 };
			const between = (value: number, a: number, b: number) =>
				value >= Math.min(a, b) - 3 && value <= Math.max(a, b) + 3;
			if (side === 'top' || side === 'bottom') {
				expect(Math.abs(arrowMiddle.x - (target.x + target.width / 2))).toBeLessThan(2);
				const bubbleEdge = side === 'top' ? bubble.y + bubble.height : bubble.y;
				const targetEdge = side === 'top' ? target.y : target.y + target.height;
				expect(between(arrowMiddle.y, bubbleEdge, targetEdge)).toBe(true);
			} else {
				expect(Math.abs(arrowMiddle.y - (target.y + target.height / 2))).toBeLessThan(2);
				const bubbleEdge = side === 'left' ? bubble.x + bubble.width : bubble.x;
				const targetEdge = side === 'left' ? target.x : target.x + target.width;
				expect(between(arrowMiddle.x, bubbleEdge, targetEdge)).toBe(true);
			}
		});
	}

	test('has no accessibility violations while open, and closes when the pointer leaves [tt-6, ngtt-6]', async ({
		page,
	}) => {
		await page.locator('#top-trigger').hover();
		await expect(page.locator('#top-tooltip')).toBeVisible();
		await checkA11y(page, undefined, a11yRules);
		await page.mouse.move(5, 5);
		await expect(page.locator('#top-tooltip')).toHaveCount(0);
	});

	test('opens on keyboard focus and closes when the trigger is pressed [tt-7, tt-38, ngtt-5, ngtt-83]', async ({
		page,
	}) => {
		await page.keyboard.press('Tab');
		await expect(page.locator('#top-trigger')).toBeFocused();
		await expect(page.locator('#top-tooltip')).toBeVisible();
		await page.keyboard.press('Enter');
		await expect(page.locator('#top-tooltip')).toHaveCount(0);
	});
});

test.describe('tooltip-next logical sides', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'tooltip-next--logical-sides');
	});

	for (const dir of ['ltr', 'rtl'] as const) {
		for (const side of ['inline-start', 'inline-end'] as const) {
			test(`opens ${side} in ${dir}, reports ${side} and points its arrow at the trigger`, async ({ page }) => {
				await page.evaluate((direction) => {
					document.documentElement.dir = direction;
				}, dir);
				const trigger = page.locator(`#${side}-trigger`);
				const tooltip = page.locator(`#${side}-tooltip`);
				await trigger.hover();
				await expect(tooltip).toBeVisible();
				await expect(tooltip).toHaveAttribute('data-side', side);
				await expect(tooltip.locator('hlm-tooltip-arrow')).toHaveAttribute('data-side', side);
				await expect.poll(() => tooltip.evaluate((element) => element.getAnimations().length)).toBe(0);

				const arrow = await tooltip.locator('hlm-tooltip-arrow').boundingBox();
				const target = await trigger.boundingBox();
				const bubble = await tooltip.boundingBox();
				if (arrow === null || target === null || bubble === null) throw new Error('nothing to measure');
				const before = (side === 'inline-start') === (dir === 'ltr');
				const arrowMiddle = { x: arrow.x + arrow.width / 2, y: arrow.y + arrow.height / 2 };
				const bubbleEdge = before ? bubble.x + bubble.width : bubble.x;
				const targetEdge = before ? target.x : target.x + target.width;
				expect(before ? bubble.x < target.x : bubble.x > target.x).toBe(true);
				expect(Math.abs(arrowMiddle.y - (target.y + target.height / 2))).toBeLessThan(2);
				expect(arrowMiddle.x).toBeGreaterThanOrEqual(Math.min(bubbleEdge, targetEdge) - 3);
				expect(arrowMiddle.x).toBeLessThanOrEqual(Math.max(bubbleEdge, targetEdge) + 3);
			});
		}
	}
});

test.describe('tooltip-next provider', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'tooltip-next--provider');
	});

	test('waits for the delay of the provider first, then opens the next tooltip at once, sooner than the delay [tt-92, tt-97]', async ({
		page,
	}) => {
		const provider = page.locator('[hlmTooltipProvider]');
		const delay = Number(await provider.getAttribute('delay'));
		expect(delay, 'the story sets a delay to wait for').toBeGreaterThan(0);

		await expect(page.locator('#bold-tooltip')).toHaveCount(0);
		const boldOpened = await measureOpening(page, '#bold-trigger', '#bold-tooltip');
		await page.locator('#bold-trigger').hover();
		expect(await boldOpened()).toBeGreaterThanOrEqual(delay);
		await expect(page.locator('#bold-tooltip')).toBeVisible();

		await expect(page.locator('#italic-tooltip')).toHaveCount(0);
		const italicOpened = await measureOpening(page, '#italic-trigger', '#italic-tooltip');
		await page.locator('#italic-trigger').hover();
		expect(await italicOpened()).toBeLessThan(delay);
		await expect(page.locator('#italic-tooltip')).toBeVisible();
		await expect(page.locator('#italic-tooltip')).toHaveAttribute('data-instant', 'delay');
		await expect(page.locator('#bold-tooltip')).toHaveCount(0);
	});
});
