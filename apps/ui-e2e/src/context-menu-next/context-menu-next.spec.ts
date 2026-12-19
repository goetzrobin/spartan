import { checkA11y, expect, gotoStory, recordSubmenuFrames, submenuFrames, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
		region: { enabled: false },
	},
};

type Page = import('@playwright/test').Page;

async function rightClickAt(page: Page, id: string, dx: number, dy: number): Promise<{ x: number; y: number }> {
	const box = await page.locator(`#${id}`).boundingBox();
	if (!box) throw new Error(`No box for ${id}`);
	const point = { x: Math.round(box.x + dx), y: Math.round(box.y + dy) };
	await page.mouse.click(point.x, point.y, { button: 'right' });
	return point;
}

test.describe('context-menu-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'context-menu-next--default');
	});

	test('opens at the pointer on right click, with the menu roles and no item highlighted', async ({ page }) => {
		const menu = page.locator('#account-menu');
		const point = await rightClickAt(page, 'account', 40, 30);
		await expect(menu).toBeVisible();
		await expect(menu).not.toHaveAttribute('data-starting-style');
		await expect(menu).toHaveAttribute('role', 'menu');
		await expect(menu).toBeFocused();
		await expect(page.locator('#profile')).toHaveAttribute('role', 'menuitem');
		await checkA11y(page, undefined, a11yRules);

		const box = await menu.boundingBox();
		if (!box) throw new Error('No box');
		expect(Math.abs(box.x - (point.x + 2))).toBeLessThanOrEqual(1);
		expect(Math.abs(box.y - (point.y - 5))).toBeLessThanOrEqual(1);
	});

	test('a left click on the area does not open the menu', async ({ page }) => {
		await page.locator('#account').click();
		await page.waitForTimeout(200);
		await expect(page.locator('#account-menu')).toHaveCount(0);
	});

	test('a second right click moves the open menu to the new point', async ({ page }) => {
		const menu = page.locator('#account-menu');
		await rightClickAt(page, 'account', 200, 110);
		await expect(menu).toBeVisible();
		await expect(menu).not.toHaveAttribute('data-starting-style');
		const first = await menu.boundingBox();
		const point = await rightClickAt(page, 'account', 20, 20);
		await expect
			.poll(async () => {
				const box = await menu.boundingBox();
				return box === null ? null : Math.round(box.x);
			})
			.toBe(point.x + 2);
		// The first opening's enter animation can still be running when the menu moves; read the box once it ends.
		await expect.poll(() => menu.evaluate((element) => element.getAnimations().length)).toBe(0);
		const second = await menu.boundingBox();
		if (!first || !second) throw new Error('No box');
		expect(Math.abs(second.y - (point.y - 5))).toBeLessThanOrEqual(1);
		expect(second.x).toBeLessThan(first.x - 100);
		await expect(menu).toHaveCount(1);
	});

	test('the arrow keys, typing and Enter work as in a dropdown menu, and Escape closes it', async ({ page }) => {
		const menu = page.locator('#account-menu');
		await rightClickAt(page, 'account', 40, 30);
		await expect(menu).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#profile')).toBeFocused();
		await page.keyboard.press('End');
		await expect(page.locator('#logout')).toBeFocused();
		await page.keyboard.press('ArrowUp');
		await expect(page.locator('#api')).toBeFocused();
		await page.keyboard.press('b');
		await expect(page.locator('#billing')).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(menu).toHaveCount(0);

		await rightClickAt(page, 'account', 40, 30);
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('Enter');
		await expect(menu).toHaveCount(0);
	});

	test('an item click and a press outside close the menu [ngctx-8, ngctx-29]', async ({ page }) => {
		const menu = page.locator('#account-menu');
		await rightClickAt(page, 'account', 40, 30);
		await page.locator('#settings').click();
		await expect(menu).toHaveCount(0);

		await rightClickAt(page, 'account', 40, 30);
		await expect(menu).toBeVisible();
		await page.mouse.click(10, 10);
		await expect(menu).toHaveCount(0);
	});

	test('the context menu key opens the menu from a focused element in the area', async ({ page }) => {
		await page.locator('#account').evaluate((element) => {
			element.setAttribute('tabindex', '0');
			element.focus();
		});
		await page.keyboard.press('Shift+F10');
		await expect(page.locator('#account-menu')).toBeVisible();
		await expect(page.locator('#profile')).toBeFocused();
	});
});

test.describe('context-menu-next items and submenus', () => {
	test('checkbox and radio items change and keep the menu open', async ({ page }) => {
		await gotoStory(page, 'context-menu-next--checkbox-and-radio');
		await rightClickAt(page, 'view', 40, 30);
		const menu = page.locator('#view-menu');
		await expect(menu).toBeVisible();
		await expect(menu).not.toHaveAttribute('data-starting-style');
		await checkA11y(page, undefined, a11yRules);

		const statusBar = page.locator('#status-bar');
		await expect(statusBar).toHaveAttribute('aria-checked', 'true');
		await statusBar.click();
		await expect(statusBar).toHaveAttribute('aria-checked', 'false');
		await page.locator('#position-right').click();
		await expect(page.locator('#position-right')).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('#position-bottom')).toHaveAttribute('aria-checked', 'false');
		await expect(menu).toBeVisible();
	});

	test('a submenu opens on hover and an item in it closes the whole menu [old-ctx-1]', async ({ page }) => {
		await gotoStory(page, 'context-menu-next--submenu');
		await rightClickAt(page, 'team', 40, 30);
		await expect(page.locator('#team-menu')).not.toHaveAttribute('data-starting-style');
		await page.locator('#invite').hover();
		const submenu = page.locator('#invite-menu');
		await expect(submenu).toBeVisible();
		await expect(submenu).not.toHaveAttribute('data-starting-style');
		await expect(page.locator('#invite')).toHaveAttribute('aria-expanded', 'true');
		await checkA11y(page, undefined, a11yRules);
		await page.locator('#email').click();
		await expect(submenu).toHaveCount(0);
		await expect(page.locator('#team-menu')).toHaveCount(0);
	});

	test('a submenu is beside its trigger on the right from the first frame it shows', async ({ page }) => {
		await gotoStory(page, 'context-menu-next--submenu');
		await rightClickAt(page, 'team', 40, 30);
		await expect(page.locator('#team-menu')).not.toHaveAttribute('data-starting-style');
		await recordSubmenuFrames(page, '#invite-menu', '#invite');
		await page.locator('#invite').hover();
		const frames = await submenuFrames(page);
		expect(frames.length).toBeGreaterThan(0);
		for (const frame of frames) {
			expect(frame).toEqual({ side: 'inline-end', left: frame.triggerRight, triggerRight: frame.triggerRight });
		}
	});

	test('the arrow keys walk three levels of submenus and Escape closes one level at a time', async ({ page }) => {
		await gotoStory(page, 'context-menu-next--nested-submenus');
		await rightClickAt(page, 'file', 40, 30);
		await expect(page.locator('#file-menu')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#share')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#share-link')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#export-pdf')).toBeFocused();
		await expect(page.locator('#export-menu')).not.toHaveAttribute('data-starting-style');
		await checkA11y(page, undefined, a11yRules);

		await page.keyboard.press('Escape');
		await expect(page.locator('#export-menu')).toHaveCount(0);
		await expect(page.locator('#export')).toBeFocused();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#share-menu')).toHaveCount(0);
		await expect(page.locator('#share')).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(page.locator('#file-menu')).toHaveCount(0);
	});

	test('in a right-to-left page the submenu opens to the left with ArrowLeft', async ({ page }) => {
		await gotoStory(page, 'context-menu-next--right-to-left');
		await rightClickAt(page, 'rtl-trigger', 150, 30);
		await expect(page.locator('#rtl-menu')).toHaveAttribute('dir', 'rtl');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#rtl-invite')).toBeFocused();
		await page.keyboard.press('ArrowLeft');
		const submenu = page.locator('#rtl-invite-menu');
		await expect(page.locator('#rtl-email')).toBeFocused();
		await expect(submenu).not.toHaveAttribute('data-starting-style');
		await expect(submenu).toHaveAttribute('data-side', 'inline-end');
		const item = await page.locator('#rtl-invite').boundingBox();
		const box = await submenu.boundingBox();
		if (!item || !box) throw new Error('No box');
		expect(box.x + box.width).toBeLessThanOrEqual(item.x + 1);
		await checkA11y(page, undefined, a11yRules);
		await page.keyboard.press('ArrowRight');
		await expect(submenu).toHaveCount(0);
	});
});

test.describe('context-menu-next in a dialog', () => {
	test('opens at the pointer inside the dialog, and Escape closes the menu before the dialog', async ({ page }) => {
		await gotoStory(page, 'context-menu-next--in-dialog');
		await page.locator('#open-dialog').click();
		const dialog = page.locator('#dialog');
		await expect(dialog).toBeVisible();
		await expect(dialog).not.toHaveAttribute('data-starting-style');
		await page.waitForTimeout(300);
		const menu = page.locator('#dialog-menu');
		const point = await rightClickAt(page, 'dialog-trigger', 40, 30);
		await expect(menu).toBeVisible();
		await expect(menu).not.toHaveAttribute('data-starting-style');
		await checkA11y(page, undefined, a11yRules);
		const box = await menu.boundingBox();
		if (!box) throw new Error('No box');
		expect(Math.abs(box.x - (point.x + 2))).toBeLessThanOrEqual(1);

		await page.keyboard.press('Escape');
		await expect(menu).toHaveCount(0);
		await expect(dialog).toBeVisible();

		await rightClickAt(page, 'dialog-trigger', 40, 30);
		await page.locator('#rename').click();
		await expect(menu).toHaveCount(0);
		await expect(dialog).toBeVisible();
	});
});
