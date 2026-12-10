import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

test.describe('separator', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'separator--default');

		await checkA11y(page, STORY_ROOT, {
			rules: {
				'page-has-heading-one': { enabled: false },
				'landmark-one-main': { enabled: false },
			},
		});
	});

	test('should find one horizontal decorator and two vertical decorators, which are display only [sep-1, ngsep-1, ngsep-4, ngsep-7, ng-sep-1]', async ({
		page,
	}) => {
		await expect(page.locator('hlm-separator')).toHaveCount(3);
		await expect(page.getByRole('separator')).toHaveCount(1);
		await expect(page.getByRole('separator').first()).toHaveAttribute('data-orientation', 'horizontal');
		await expect(page.getByRole('none').first()).not.toHaveAttribute('aria-orientation', 'horizontal');

		await expect(page.getByRole('none')).toHaveCount(2);
		await expect(page.getByRole('none').first()).toHaveAttribute('data-orientation', 'vertical');
		await expect(page.getByRole('none').first()).not.toHaveAttribute('aria-orientation', 'vertical');
	});
});
