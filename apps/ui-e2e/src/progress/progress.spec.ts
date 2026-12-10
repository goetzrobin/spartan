import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

test.describe('progress', () => {
	test.describe('LoadingNotStarted', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'progress--loading-not-started');
		});

		test('should give the correct roles and data values to indicators with values and indeterminate if null [ng-prg-3]', async ({
			page,
		}) => {
			await checkA11y(page, STORY_ROOT, {
				rules: {
					'page-has-heading-one': { enabled: false },
					'landmark-one-main': { enabled: false },
				},
			});

			await expect(page.getByLabel(/loading \(not started\)/i)).toHaveAttribute('aria-labelledby', 'loading');
			await expect(page.getByLabel(/loading \(not started\)/i)).toHaveAttribute('aria-valuemax', '100');
			await expect(page.getByLabel(/loading \(not started\)/i)).toHaveAttribute('aria-valuemin', '0');
			await expect(page.getByLabel(/loading \(not started\)/i)).toHaveAttribute('data-max', '100');
			await expect(page.getByLabel(/loading \(not started\)/i)).toHaveAttribute('data-value', '0');
			await expect(page.getByLabel(/loading \(not started\)/i)).toHaveAttribute('aria-valuenow', '0');
			await expect(page.getByLabel(/loading \(not started\)/i)).toHaveAttribute('data-state', 'loading');
			await expect(
				page
					.getByLabel(/loading \(not started\)/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-max', '100');
			await expect(
				page
					.getByLabel(/loading \(not started\)/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-value', '0');
			await expect(
				page
					.getByLabel(/loading \(not started\)/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-state', 'loading');
		});
	});

	test.describe('LoadingStarted', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'progress--loading-started');
		});

		test('should give the correct roles and data values to indicators with values and indeterminate if null [ng-prg-3]', async ({
			page,
		}) => {
			await checkA11y(page, STORY_ROOT, {
				rules: {
					'page-has-heading-one': { enabled: false },
					'landmark-one-main': { enabled: false },
				},
			});

			await expect(page.getByLabel(/loading \(started\)/i)).toHaveAttribute('aria-labelledby', 'loading');
			await expect(page.getByLabel(/loading \(started\)/i)).toHaveAttribute('aria-valuemax', '100');
			await expect(page.getByLabel(/loading \(started\)/i)).toHaveAttribute('aria-valuemin', '0');
			await expect(page.getByLabel(/loading \(started\)/i)).toHaveAttribute('data-max', '100');
			await expect(page.getByLabel(/loading \(started\)/i)).toHaveAttribute('data-value', '30');
			await expect(page.getByLabel(/loading \(started\)/i)).toHaveAttribute('aria-valuenow', '30');
			await expect(page.getByLabel(/loading \(started\)/i)).toHaveAttribute('data-state', 'loading');
			await expect(
				page
					.getByLabel(/loading \(started\)/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-max', '100');
			await expect(
				page
					.getByLabel(/loading \(started\)/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-value', '30');
			await expect(
				page
					.getByLabel(/loading \(started\)/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-state', 'loading');
		});
	});

	test.describe('Indeterminate', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'progress--indeterminate');
		});

		test('should give the correct roles and data values to indicators with values and indeterminate if null [ngprg-38, ng-prg-3]', async ({
			page,
		}) => {
			await checkA11y(page, STORY_ROOT, {
				rules: {
					'page-has-heading-one': { enabled: false },
					'landmark-one-main': { enabled: false },
				},
			});

			await expect(page.getByLabel(/indeterminate/i)).toHaveAttribute('aria-labelledby', 'indeterminate');
			await expect(page.getByLabel(/indeterminate/i)).toHaveAttribute('aria-valuemax', '100');
			await expect(page.getByLabel(/indeterminate/i)).toHaveAttribute('aria-valuemin', '0');
			await expect(page.getByLabel(/indeterminate/i)).toHaveAttribute('data-max', '100');
			await expect(page.getByLabel(/indeterminate/i)).not.toHaveAttribute('data-value');
			await expect(page.getByLabel(/indeterminate/i)).not.toHaveAttribute('aria-valuenow');
			await expect(page.getByLabel(/indeterminate/i)).toHaveAttribute('data-state', 'indeterminate');
			await expect(
				page
					.getByLabel(/indeterminate/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-max', '100');
			await expect(
				page
					.getByLabel(/indeterminate/i)
					.locator('hlm-progress-indicator')
					.first(),
			).not.toHaveAttribute('data-value');
			await expect(
				page
					.getByLabel(/indeterminate/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-state', 'indeterminate');
		});
	});

	test.describe('Complete', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'progress--complete');
		});

		test('should give the correct roles and data values to indicators with values and indeterminate if null [ng-prg-3]', async ({
			page,
		}) => {
			await checkA11y(page, STORY_ROOT, {
				rules: {
					'page-has-heading-one': { enabled: false },
					'landmark-one-main': { enabled: false },
				},
			});

			await expect(page.getByLabel(/complete/i)).toHaveAttribute('aria-labelledby', 'complete');
			await expect(page.getByLabel(/complete/i)).toHaveAttribute('aria-valuemax', '100');
			await expect(page.getByLabel(/complete/i)).toHaveAttribute('aria-valuemin', '0');
			await expect(page.getByLabel(/complete/i)).toHaveAttribute('data-max', '100');
			await expect(page.getByLabel(/complete/i)).toHaveAttribute('data-value', '100');
			await expect(page.getByLabel(/complete/i)).toHaveAttribute('aria-valuenow', '100');
			await expect(page.getByLabel(/complete/i)).toHaveAttribute('data-state', 'complete');
			await expect(
				page
					.getByLabel(/complete/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-max', '100');
			await expect(
				page
					.getByLabel(/complete/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-value', '100');
			await expect(
				page
					.getByLabel(/complete/i)
					.locator('hlm-progress-indicator')
					.first(),
			).toHaveAttribute('data-state', 'complete');
		});
	});
});
