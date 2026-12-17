import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

test.describe('separator-next', () => {
	test('should find one horizontal decorator and two vertical decorators, which are display only [old-sep-1, ng-sep-1]', async ({
		page,
	}) => {
		await gotoStory(page, 'separator-next--default');
		await checkA11y(page, STORY_ROOT, {
			rules: {
				'page-has-heading-one': { enabled: false },
				'landmark-one-main': { enabled: false },
			},
		});

		await expect(page.locator('hlm-separator')).toHaveCount(3);
		await expect(page.getByRole('separator')).toHaveCount(1);
		await expect(page.getByRole('separator').first()).toHaveAttribute('data-orientation', 'horizontal');
		await expect(page.getByRole('separator').first()).toHaveAttribute('aria-orientation', 'horizontal');

		await expect(page.getByRole('none')).toHaveCount(2);
		await expect(page.getByRole('none').first()).toHaveAttribute('data-orientation', 'vertical');
		await expect(page.getByRole('none').first()).not.toHaveAttribute('aria-orientation');
		await expect(page.getByRole('none').last()).not.toHaveAttribute('aria-orientation');
	});

	test('paints a horizontal separator as a full-width line and a vertical one as a full-height line', async ({
		page,
	}) => {
		await gotoStory(page, 'separator-next--default');
		const line = page.locator('#line');
		const parent = await line.locator('..').boundingBox();
		const lineBox = await line.boundingBox();
		expect(lineBox?.height).toBe(1);
		expect(lineBox?.width).toBe(parent?.width);

		const upright = await page.getByRole('none').first().boundingBox();
		expect(upright?.width).toBe(1);
		expect(upright?.height).toBe(20);
	});

	test('a separator that is not decorative has the separator role and its orientation [sep-1, sep-2, ngsep-1, ngsep-3]', async ({
		page,
	}) => {
		await gotoStory(page, 'separator-next--semantic');
		await checkA11y(page, STORY_ROOT, {
			rules: {
				'page-has-heading-one': { enabled: false },
				'landmark-one-main': { enabled: false },
			},
		});
		await expect(page.getByRole('separator')).toHaveCount(2);
		await expect(page.locator('#upright')).toHaveAttribute('aria-orientation', 'vertical');
		await expect(page.locator('#upright')).toHaveAttribute('data-orientation', 'vertical');
		await expect(page.locator('#flat')).toHaveAttribute('aria-orientation', 'horizontal');
		const upright = await page.locator('#upright').boundingBox();
		expect(upright?.width).toBe(1);
		expect(upright?.height).toBe(40);
	});
});
