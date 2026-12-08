import type { Locator, Page } from '@playwright/test';
import { checkA11y, expect, gotoStory, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

const MAX_TABS = 20;
const NARROW_VIEWPORT = { width: 400, height: 800 };
const VIEWPORT_MARGIN = 32;
const SMALL_MAX_WIDTH = 384;

async function tabTo(page: Page, target: Locator): Promise<void> {
	for (let presses = 0; presses < MAX_TABS; presses++) {
		if (await target.evaluate((element) => element === document.activeElement)) return;
		await page.keyboard.press('Tab');
	}
	await expect(target).toBeFocused();
}

test.describe('dialog-next from the keyboard', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'dialog-next--default');
	});

	for (const key of ['Enter', 'Space'] as const) {
		test(`${key} on the trigger opens it, ${key} on Close closes it and gives focus back [old-dlg-22, old-dlg-23]`, async ({
			page,
		}) => {
			const trigger = page.locator('#edit-profile');
			const dialog = page.getByRole('dialog', { name: 'Edit profile' });
			await tabTo(page, trigger);
			await page.keyboard.press(key);
			await expect(dialog).toBeVisible();
			await expect(dialog).toHaveAttribute('aria-modal', 'true');
			await expect(dialog).toHaveAttribute('tabindex', '-1');
			await expect(page.locator('#profile-name')).toBeFocused();

			for (let presses = 0; presses < 4; presses++) {
				await page.keyboard.press('Tab');
				expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
			}
			await tabTo(page, page.locator('#cancel'));
			await page.keyboard.press(key);
			await expect(dialog).toHaveCount(0);
			await expect(trigger).toBeFocused();

			await page.keyboard.press(key);
			await expect(dialog).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(dialog).toHaveCount(0);
			await expect(trigger).toBeFocused();
		});
	}

	test('takes the width its max-width allows, not its content width, on a narrow and a wide page [old-dlg-18]', async ({
		page,
	}) => {
		const dialog = page.getByRole('dialog', { name: 'Edit profile' });
		const widthWhenOpenedAt = async (size: { width: number; height: number }) => {
			await page.setViewportSize(size);
			await page.locator('#edit-profile').click();
			await expect.poll(() => dialog.evaluate((element) => element.getAnimations().length)).toBe(0);
			const width = (await dialog.boundingBox())?.width;
			await page.keyboard.press('Escape');
			await expect(dialog).toHaveCount(0);
			return width;
		};
		const viewport = page.viewportSize();
		if (viewport === null) throw new Error('no viewport');
		expect(await widthWhenOpenedAt(NARROW_VIEWPORT)).toBeCloseTo(NARROW_VIEWPORT.width - VIEWPORT_MARGIN, 0);
		expect(await widthWhenOpenedAt(viewport)).toBeCloseTo(SMALL_MAX_WIDTH, 0);
	});
});

test.describe('dialog-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'dialog-next--default');
		await page.locator('#edit-profile').click();
		await expect(page.getByRole('dialog')).toBeVisible();
	});

	test('opens centered over a backdrop, labelled by its title, with focus on the first field', async ({ page }) => {
		const dialog = page.getByRole('dialog', { name: 'Edit profile' });
		await expect(dialog).toHaveAttribute('aria-modal', 'true');
		await expect(page.locator('#profile-name')).toBeFocused();
		await expect.poll(() => dialog.evaluate((element) => element.getAnimations().length)).toBe(0);

		const box = await dialog.boundingBox();
		const viewport = page.viewportSize();
		if (box === null || viewport === null) throw new Error('nothing to measure');
		expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(1);
		expect(Math.abs(box.y + box.height / 2 - viewport.height / 2)).toBeLessThan(1);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCSS('background-color', /0\.1\)|0\.5\)|0\.3\)/);
		await checkA11y(page, undefined, a11yRules);
	});

	test('keeps Tab inside and the page behind it out of reach [dlg-23]', async ({ page }) => {
		const dialog = page.getByRole('dialog');
		for (let presses = 0; presses < 6; presses++) {
			await page.keyboard.press('Tab');
			expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
		}
		expect(await page.locator('#edit-profile').evaluate((element) => element.closest('[inert]') !== null)).toBe(true);
	});

	test('closes on Escape, on the backdrop, and from its close buttons, and gives focus back [dlg-109, dlg-173, ngdlg-17, ngdlg-41, ngdlg-147, old-dlg-21]', async ({
		page,
	}) => {
		const dialog = page.getByRole('dialog');
		const trigger = page.locator('#edit-profile');

		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await trigger.click();
		await expect(dialog).toBeVisible();
		await page.mouse.click(10, 10);
		await expect(dialog).toHaveCount(0);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);

		await trigger.click();
		await dialog.getByRole('button', { name: 'Close' }).click();
		await expect(dialog).toHaveCount(0);

		await trigger.click();
		await page.locator('#cancel').click();
		await expect(dialog).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});
});

test.describe('dialog-next nested', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'dialog-next--nested-dialog');
		await page.locator('#open-first').click();
		await page.locator('#open-nested').click();
		await expect(page.getByRole('dialog', { name: 'Nested dialog' })).toBeVisible();
	});

	test('opens over the first dialog, takes focus and puts the first dialog out of reach [dlg-106]', async ({
		page,
	}) => {
		const nested = page.getByRole('dialog', { name: 'Nested dialog' });
		await expect(nested).toHaveAttribute('aria-modal', 'true');
		await expect(page.locator('#close-nested')).toBeFocused();
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(2);
		expect(await page.locator('#first-dialog').evaluate((element) => element.closest('[inert]') !== null)).toBe(true);
		for (let presses = 0; presses < 4; presses++) {
			await page.keyboard.press('Tab');
			expect(await nested.evaluate((element) => element.contains(document.activeElement))).toBe(true);
		}
		await checkA11y(page, undefined, a11yRules);
	});

	test('Escape closes the nested dialog first, then the first one', async ({ page }) => {
		await page.keyboard.press('Escape');
		await expect(page.locator('#nested-dialog')).toHaveCount(0);
		await expect(page.locator('#first-dialog')).toBeVisible();
		await expect(page.locator('#open-nested')).toBeFocused();

		await page.keyboard.press('Escape');
		await expect(page.locator('#first-dialog')).toHaveCount(0);
		await expect(page.locator('#open-first')).toBeFocused();
	});

	test('a press on the backdrop closes one dialog at a time [dlg-28]', async ({ page }) => {
		await page.mouse.click(10, 10);
		await expect(page.locator('#nested-dialog')).toHaveCount(0);
		await expect(page.locator('#first-dialog')).toBeVisible();
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(1);

		await page.mouse.click(10, 10);
		await expect(page.locator('#first-dialog')).toHaveCount(0);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);
	});

	test('after the nested dialog closes, a press on the backdrop closes the first one and gives focus to its trigger [old-dlg-24]', async ({
		page,
	}) => {
		await page.locator('#close-nested').click();
		await expect(page.locator('#nested-dialog')).toHaveCount(0);
		await expect(page.locator('#open-nested')).toBeFocused();
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(1);

		await page.mouse.click(10, 10);
		await expect(page.locator('#first-dialog')).toHaveCount(0);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);
		await expect(page.locator('#open-first')).toBeFocused();
	});

	test('its close button leaves the first dialog open and usable [dlg-27]', async ({ page }) => {
		await page.locator('#close-nested').click();
		await expect(page.locator('#nested-dialog')).toHaveCount(0);
		await expect(page.locator('#first-dialog')).toBeVisible();
		expect(await page.locator('#first-dialog').evaluate((element) => element.closest('[inert]') !== null)).toBe(false);
		await page.locator('#open-nested').click();
		await expect(page.locator('#nested-dialog')).toBeVisible();
	});
});

test.describe('dialog-next from a context menu', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'dialog-next--context-menu');
	});

	test('a menu item opens the dialog, and the dialog outlives the menu [ngdlg-35, ngdlg-116, ngdlg-140, old-dlg-25]', async ({
		page,
	}) => {
		await checkA11y(page, undefined, a11yRules);
		await page.locator('#context-area').click({ button: 'right' });
		await expect(page.getByRole('menu')).toBeVisible();
		await page.locator('#print-item').click();

		const dialog = page.getByRole('dialog', { name: 'Print this page' });
		await expect(dialog).toBeVisible();
		await expect(page.getByRole('menu')).toHaveCount(0);
		await expect(dialog).toContainText('Are you sure you want to print this page?');
		expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
		await expect.poll(() => dialog.evaluate((element) => element.getAnimations().length)).toBe(0);
		await checkA11y(page, undefined, a11yRules);

		await page.locator('#print-cancel').click();
		await expect(dialog).toHaveCount(0);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);

		await page.locator('#context-area').click({ button: 'right' });
		await page.locator('#print-item').click();
		await expect(dialog).toBeVisible();
	});
});

test.describe('dialog-next opened from code', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'dialog-next--dynamic-component');
	});

	test('opens the component, closes from the close button and the backdrop, and gives focus back [old-dlg-6, old-dlg-21, old-dlg-26]', async ({
		page,
	}) => {
		const opener = page.locator('#select-user');
		const dialog = page.getByRole('dialog', { name: 'Select user' });

		await opener.click();
		await expect(dialog).toBeVisible();
		await expect(dialog).toHaveAttribute('aria-modal', 'true');
		await expect(page.locator('dialog-next-select-user')).toHaveCount(1);
		await expect.poll(() => dialog.evaluate((element) => element.getAnimations().length)).toBe(0);
		await checkA11y(page, undefined, a11yRules);

		await dialog.getByRole('button', { name: 'Close' }).click();
		await expect(dialog).toHaveCount(0);
		await expect(page.locator('[data-brn-dialog-host]')).toHaveCount(0);
		await expect(opener).toBeFocused();

		await opener.click();
		await expect(dialog).toBeVisible();
		await page.mouse.click(10, 10);
		await expect(dialog).toHaveCount(0);
		await expect(opener).toBeFocused();
		await expect(page.locator('#selected')).toHaveText('Selected: nobody');
	});

	test('hands the picked user back to the code that opened it', async ({ page }) => {
		await page.locator('#select-user').click();
		await page.getByRole('button', { name: /Josie Crane/ }).click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page.locator('#selected')).toHaveText('Selected: Josie Crane');
	});

	test('can leave the close button out [old-dlg-27]', async ({ page }) => {
		await page.locator('#select-team').click();
		const dialog = page.getByRole('dialog');
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole('button', { name: 'Close' })).toHaveCount(0);
	});

	test('the close button of a dialog opened from inside another one leaves one backdrop, and a press on it closes the first [old-dlg-28]', async ({
		page,
	}) => {
		await page.locator('#select-user').click();
		await page.locator('#confirm-first').click();
		await expect(page.getByRole('dialog')).toHaveCount(2);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(2);

		await page.getByRole('dialog').nth(1).getByRole('button', { name: 'Close' }).click();
		await expect(page.getByRole('dialog')).toHaveCount(1);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(1);
		await expect(page.locator('#confirm-first')).toBeFocused();

		await page.mouse.click(10, 10);
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);
		await expect(page.locator('#select-user')).toBeFocused();
	});

	test('a dialog opened from inside another one closes first [dlg-37]', async ({ page }) => {
		await page.locator('#select-user').click();
		await page.locator('#confirm-first').click();
		await expect(page.getByRole('dialog')).toHaveCount(2);

		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(1);
		await expect(page.locator('#confirm-first')).toBeFocused();

		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page.locator('#select-user')).toBeFocused();
	});
});
