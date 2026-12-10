import { checkA11y, expect, gotoStory, test } from '../support';

test.describe('item', () => {
	test.describe('Default', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'item--default');
		});

		test('should render basic item correctly', async ({ page }) => {
			await expect(page.locator('hlm-item').first()).not.toHaveCount(0);
			await expect(page.locator('hlm-item-title').first()).toContainText('Basic Item');
			await expect(page.locator('[hlmItemDescription]').first()).toContainText(
				'A simple item with title and description',
			);
			await expect(
				page
					.locator('hlm-item-actions')
					.first()
					.locator('button')
					.filter({ hasText: /Action/ }),
			).not.toHaveCount(0);
		});

		test('should render link item correctly', async ({ page }) => {
			await expect(page.locator('a[hlmItem]')).not.toHaveCount(0);
			await expect(page.locator('a[hlmItem]').locator('ng-icon[name="lucideBadgeCheck"]')).not.toHaveCount(0);
			await expect(
				page
					.locator('a[hlmItem]')
					.locator('hlm-item-title')
					.filter({ hasText: /Your profile has been verified/ }),
			).not.toHaveCount(0);
		});

		test('should pass accessibility checks', async ({ page }) => {
			await expect(page.locator('hlm-item')).not.toHaveCount(0);
			await checkA11y(page, 'hlm-item');
		});
	});

	test.describe('Avatar', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'item--avatar');
		});

		test('should render items with avatars', async ({ page }) => {
			await expect(page.locator('hlm-item').nth(1)).toBeAttached();
			await expect(page.locator('hlm-item').first().locator('hlm-avatar')).not.toHaveCount(0);
			await expect(
				page
					.locator('hlm-item')
					.first()
					.locator('hlm-item-title')
					.filter({ hasText: /Evil Rabbit/ }),
			).not.toHaveCount(0);
		});

		test('should pass accessibility checks', async ({ page }) => {
			await expect(page.locator('hlm-item')).not.toHaveCount(0);
			await checkA11y(page, 'hlm-item', {
				rules: {
					'color-contrast': { enabled: false },
				},
			});
		});
	});

	test.describe('Dropdown', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'item--dropdown');
		});

		test('should open dropdown and show items', async ({ page }) => {
			await page.locator('button[hlmBtn]').click();
			await expect(page.locator('hlm-dropdown-menu-content')).not.toHaveCount(0);
			await expect(page.locator('[hlmDropdownMenuItem]')).toHaveCount(3);
			await expect(page.locator('[hlmDropdownMenuItem]').first().locator('hlm-item')).not.toHaveCount(0);
		});

		test('should pass accessibility checks', async ({ page }) => {
			await expect(page.locator('button[hlmBtn]')).not.toHaveCount(0);
			await checkA11y(page, 'button[hlmBtn]', {
				rules: {
					'color-contrast': { enabled: false },
				},
			});
			await page.locator('button[hlmBtn]').click();
			await expect(page.locator('hlm-dropdown-menu-content')).not.toHaveCount(0);
			await checkA11y(page, 'hlm-dropdown-menu-content', {
				rules: {
					'color-contrast': { enabled: false },
				},
			});
		});
	});

	test.describe('Group', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'item--group');
		});

		test('should render item group', async ({ page }) => {
			await expect(page.locator('hlm-item-group')).not.toHaveCount(0);
			await expect(page.locator('hlm-item')).toHaveCount(3);
		});
	});

	test.describe('Header', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'item--header');
		});

		test('should render items with headers', async ({ page }) => {
			await expect(page.locator('hlm-item')).toHaveCount(3);
			await expect(page.locator('hlm-item-header')).not.toHaveCount(0);
			await expect(page.locator('hlm-item-header img')).not.toHaveCount(0);
		});

		test('should pass accessibility checks', async ({ page }) => {
			await expect(page.locator('hlm-item-group')).not.toHaveCount(0);
			await checkA11y(page, 'hlm-item-group');
		});
	});

	test.describe('Icon', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'item--icon');
		});

		test('should render item with icon media', async ({ page }) => {
			await expect(page.locator('[hlmItem]')).not.toHaveCount(0);
			await expect(page.locator('[hlmItemMedia][variant="icon"]')).not.toHaveCount(0);
		});

		test('should pass accessibility checks', async ({ page }) => {
			await expect(page.locator('[hlmItem]')).not.toHaveCount(0);
			await checkA11y(page, '[hlmItem]');
		});
	});

	test.describe('Image', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'item--image');
		});

		test('should render items with image media', async ({ page }) => {
			await expect(page.locator('[hlmItem]')).toHaveCount(3);
			await expect(page.locator('[hlmItemMedia][variant="image"]')).not.toHaveCount(0);
		});
	});

	test.describe('Link', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'item--link');
		});

		test('should render link items', async ({ page }) => {
			await expect(page.locator('a[hlmItem]')).toHaveCount(2);
		});

		test('should pass accessibility checks', async ({ page }) => {
			await expect(page.locator('a[hlmItem]')).not.toHaveCount(0);
			await checkA11y(page, 'a[hlmItem]');
		});
	});

	test.describe('Size', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'item--size');
		});

		test('should render items', async ({ page }) => {
			await expect(page.locator('[hlmItem]')).toHaveCount(2);
		});

		test('should pass accessibility checks', async ({ page }) => {
			await expect(page.locator('[hlmItem]')).not.toHaveCount(0);
			await checkA11y(page, '[hlmItem]');
		});
	});

	test.describe('Variants', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'item--variants');
		});

		test('should render different variants', async ({ page }) => {
			await expect(page.locator('[hlmItem]')).toHaveCount(3);
			await expect(page.locator('[hlmItem]:not([variant])')).not.toHaveCount(0);
			await expect(page.locator('[hlmItem][variant="outline"]')).not.toHaveCount(0);
			await expect(page.locator('[hlmItem][variant="muted"]')).not.toHaveCount(0);
		});

		test('should pass accessibility checks', async ({ page }) => {
			await expect(page.locator('[hlmItem]')).not.toHaveCount(0);
			await checkA11y(page, '[hlmItem]');
		});
	});
});
