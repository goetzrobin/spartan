import type { Locator, Page } from '@playwright/test';
import { checkA11y, expect, gotoStory, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

// shadcn's destructive button text fails colour-contrast; helm keeps shadcn's colours, and the page check still
// counts it (see "Known shadcn contrast failures" in tools/ratchet/README.md).
const shadcnColours = { rules: { ...a11yRules.rules, 'color-contrast': { enabled: false } } };

const MAX_TABS = 20;
const NARROW_VIEWPORT = { width: 400, height: 800 };
const NARROW_MAX_WIDTH = 320;
const WIDE_MAX_WIDTH = 384;

async function tabTo(page: Page, target: Locator): Promise<void> {
	for (let presses = 0; presses < MAX_TABS; presses++) {
		if (await target.evaluate((element) => element === document.activeElement)) return;
		await page.keyboard.press('Tab');
	}
	await expect(target).toBeFocused();
}

test.describe('alert-dialog-next from the keyboard', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'alert-dialog-next--default');
	});

	for (const key of ['Enter', 'Space'] as const) {
		test(`${key} on the trigger opens it, ${key} on Cancel closes it, Escape closes it too [old-adlg-3, old-adlg-4]`, async ({
			page,
		}) => {
			const trigger = page.locator('#delete-account');
			const dialog = page.getByRole('alertdialog', { name: 'Are you absolutely sure?' });
			await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
			await tabTo(page, trigger);
			await page.keyboard.press(key);
			await expect(dialog).toBeVisible();
			await expect(dialog).toHaveAttribute('aria-modal', 'true');
			await expect(dialog).toHaveAttribute('tabindex', '-1');
			await expect(page.locator('#cancel')).toBeFocused();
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
			await expect(page.locator('#cancel')).toBeFocused();
			await page.keyboard.press('Escape');
			await expect(dialog).toHaveCount(0);
			await expect(trigger).toBeFocused();
		});
	}

	test('opens on a click, stays open on a press outside, and closes from Cancel [old-adlg-5]', async ({ page }) => {
		const trigger = page.locator('#delete-account');
		const dialog = page.getByRole('alertdialog');
		await trigger.click();
		await expect(dialog).toHaveCount(1);
		await expect(dialog).toHaveAttribute('tabindex', '-1');
		await expect(dialog).toHaveAttribute(
			'aria-labelledby',
			(await dialog.locator('[data-slot="alert-dialog-title"]').getAttribute('id')) ?? 'no title id',
		);

		await page.locator('#cancel').click();
		await expect(dialog).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await trigger.click();
		await page.mouse.click(10, 10);
		await expect(dialog).toHaveCount(1);
		await expect(trigger).not.toBeFocused();
		await page.locator('#cancel').click();
		await expect(dialog).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});

	test('takes the width its max-width allows, not its content width, on a narrow and a wide page [old-adlg-2]', async ({
		page,
	}) => {
		const dialog = page.getByRole('alertdialog');
		const widthWhenOpenedAt = async (size: { width: number; height: number }) => {
			await page.setViewportSize(size);
			await page.locator('#delete-account').click();
			await expect.poll(() => dialog.evaluate((element) => element.getAnimations().length)).toBe(0);
			const width = (await dialog.boundingBox())?.width;
			await page.keyboard.press('Escape');
			await expect(dialog).toHaveCount(0);
			return width;
		};
		const viewport = page.viewportSize();
		if (viewport === null) throw new Error('no viewport');
		expect(await widthWhenOpenedAt(NARROW_VIEWPORT)).toBeCloseTo(NARROW_MAX_WIDTH, 0);
		expect(await widthWhenOpenedAt(viewport)).toBeCloseTo(WIDE_MAX_WIDTH, 0);
	});
});

test.describe('alert-dialog-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'alert-dialog-next--default');
		await page.locator('#delete-account').click();
		await expect(page.getByRole('alertdialog')).toBeVisible();
	});

	test('opens centered over a backdrop as a labelled alert dialog with focus on Cancel [adlg-1, adlg-4]', async ({
		page,
	}) => {
		const dialog = page.getByRole('alertdialog', { name: 'Are you absolutely sure?' });
		await expect(dialog).toHaveAttribute('aria-modal', 'true');
		await expect(dialog).toHaveAccessibleDescription(/This action cannot be undone/);
		await expect(page.locator('#cancel')).toBeFocused();
		await expect.poll(() => dialog.evaluate((element) => element.getAnimations().length)).toBe(0);

		const box = await dialog.boundingBox();
		const viewport = page.viewportSize();
		if (box === null || viewport === null) throw new Error('nothing to measure');
		expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(1);
		expect(Math.abs(box.y + box.height / 2 - viewport.height / 2)).toBeLessThan(1);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCSS('background-color', /0\.1\)|0\.5\)|0\.3\)/);
		await checkA11y(page, undefined, a11yRules);
	});

	test('stays open on a press on the backdrop and keeps focus inside [adlg-9, adlg-13]', async ({ page }) => {
		const dialog = page.getByRole('alertdialog');
		await page.locator('#confirm').focus();
		await page.mouse.click(10, 10);
		await expect(dialog).toBeVisible();
		await expect(page.locator('#confirm')).toBeFocused();
		expect(await page.locator('#delete-account').evaluate((element) => element.closest('[inert]') !== null)).toBe(true);

		for (let presses = 0; presses < 4; presses++) {
			await page.keyboard.press('Tab');
			expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
		}
	});

	test('closes on Escape and from Cancel, and gives focus back to the trigger [adlg-2]', async ({ page }) => {
		const dialog = page.getByRole('alertdialog');
		const trigger = page.locator('#delete-account');

		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
		await expect(trigger).toBeFocused();
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);

		await trigger.click();
		await page.locator('#cancel').click();
		await expect(dialog).toHaveCount(0);
		await expect(trigger).toBeFocused();
		expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
	});

	test('the small size puts the two buttons side by side', async ({ page }) => {
		await gotoStory(page, 'alert-dialog-next--small');
		await page.locator('#discard-draft').click();
		const dialog = page.getByRole('alertdialog', { name: 'Discard this draft?' });
		await expect(dialog).toBeVisible();
		await expect.poll(() => dialog.evaluate((element) => element.getAnimations().length)).toBe(0);
		const keep = await page.locator('#keep').boundingBox();
		const discard = await page.locator('#discard').boundingBox();
		if (keep === null || discard === null) throw new Error('nothing to measure');
		expect(Math.abs(keep.y - discard.y)).toBeLessThan(1);
		await checkA11y(page, undefined, shadcnColours);
	});
});
