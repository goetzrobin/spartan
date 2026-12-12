import type { Locator } from '@playwright/test';
import { checkA11y, expect, gotoStory, test } from '../support';

// data-starting-style goes away when the enter animation starts, not when it ends. Colours and
// boxes are only final once the menu's own fade, zoom and slide have finished.
async function settled(menu: Locator): Promise<void> {
	await expect(menu).toBeVisible();
	await expect.poll(() => menu.evaluate((element) => element.getAnimations().length)).toBe(0);
}

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
		region: { enabled: false },
	},
};

test.describe('menubar-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'menubar-next--default');
	});

	test('is a menubar of menu items with one tab stop, and passes the accessibility check closed and open [old-mbar-1]', async ({
		page,
	}) => {
		const bar = page.locator('#bar');
		await expect(bar).toHaveAttribute('role', 'menubar');
		await expect(bar).toHaveAttribute('aria-orientation', 'horizontal');
		for (const id of ['#file', '#edit', '#view']) {
			await expect(page.locator(id)).toHaveAttribute('role', 'menuitem');
			await expect(page.locator(id)).toHaveAttribute('aria-haspopup', 'menu');
			await expect(page.locator(id)).toHaveAttribute('aria-expanded', 'false');
		}
		await expect(page.locator('#file')).toHaveAttribute('tabindex', '0');
		await expect(page.locator('#edit')).toHaveAttribute('tabindex', '-1');
		await checkA11y(page, undefined, a11yRules);

		await page.locator('#before').focus();
		await page.keyboard.press('Tab');
		await expect(page.locator('#file')).toBeFocused();
		await expect(page.locator('#file-menu')).toHaveCount(0);
		await page.keyboard.press('Tab');
		await expect(page.locator('#after')).toBeFocused();

		await page.locator('#view').click();
		await settled(page.locator('#view-menu'));
		await checkA11y(page, undefined, a11yRules);
	});

	test('opens on click below its trigger with no item highlighted, and closes on a second click [mb-6]', async ({
		page,
	}) => {
		const trigger = page.locator('#file');
		const menu = page.locator('#file-menu');
		await trigger.click();
		await settled(menu);
		await expect(menu).toHaveAttribute('role', 'menu');
		await expect(menu).toHaveAttribute('data-side', 'bottom');
		await expect(menu).toBeFocused();
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await expect(trigger).toHaveAttribute('aria-controls', 'file-menu');
		await expect(page.locator('#bar')).toHaveAttribute('data-has-submenu-open', '');

		const triggerBox = await trigger.boundingBox();
		const box = await menu.boundingBox();
		if (!triggerBox || !box) throw new Error('No box');
		expect(Math.abs(box.x - (triggerBox.x - 4))).toBeLessThanOrEqual(1);
		expect(Math.abs(box.y - (triggerBox.y + triggerBox.height) - 8)).toBeLessThanOrEqual(1);

		await trigger.click();
		await expect(menu).toHaveCount(0);
		await expect(page.locator('#bar')).not.toHaveAttribute('data-has-submenu-open');
	});

	test('the arrow keys move between the triggers without opening, wrap, and Home and End jump to the ends [mb-14, mb-15, mb-29, mb-30, old-mbar-1]', async ({
		page,
	}) => {
		await page.locator('#file').focus();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#edit')).toBeFocused();
		await expect(page.locator('#edit')).toHaveAttribute('tabindex', '0');
		await expect(page.locator('#file')).toHaveAttribute('tabindex', '-1');
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#view')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#file')).toBeFocused();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#view')).toBeFocused();
		await page.keyboard.press('Home');
		await expect(page.locator('#file')).toBeFocused();
		await page.keyboard.press('End');
		await expect(page.locator('#view')).toBeFocused();
		await expect(page.locator('[role="menu"]')).toHaveCount(0);
	});

	test('Enter and ArrowDown open on the first item, ArrowUp on the last, and Escape returns focus to the trigger [mb-16, mb-19, old-mbar-1]', async ({
		page,
	}) => {
		const trigger = page.locator('#edit');
		await trigger.focus();
		await page.keyboard.press('Enter');
		await expect(page.locator('#undo')).toBeFocused();
		await expect(page.locator('#undo')).toHaveAttribute('data-highlighted', '');
		await page.keyboard.press('Escape');
		await expect(page.locator('#edit-menu')).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await page.keyboard.press('ArrowUp');
		await expect(page.locator('#paste')).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(page.locator('#edit-menu')).toHaveCount(0);

		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#undo')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#redo')).toBeFocused();
	});

	test('once a menu is open, hovering another trigger opens its menu and closes the first [mb-7, mb-8]', async ({
		page,
	}) => {
		await page.locator('#edit').hover();
		await page.waitForTimeout(200);
		await expect(page.locator('[role="menu"]')).toHaveCount(0);

		await page.locator('#file').click();
		await expect(page.locator('#file-menu')).toBeVisible();
		await page.locator('#edit').hover();
		await expect(page.locator('#edit-menu')).toBeVisible();
		await expect(page.locator('#file-menu')).toHaveCount(0);
		await page.locator('#view').hover();
		await expect(page.locator('#view-menu')).toBeVisible();
		await expect(page.locator('#edit-menu')).toHaveCount(0);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(1);

		await page.keyboard.press('Escape');
		await expect(page.locator('#view-menu')).toHaveCount(0);
		await expect(page.locator('#view')).toBeFocused();
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);
	});

	test('a click on the trigger of a menu that hover opened closes it, and hover no longer opens [mb-34]', async ({
		page,
	}) => {
		await page.locator('#file').click();
		await page.locator('#edit').hover();
		await expect(page.locator('#edit-menu')).toBeVisible();
		await page.locator('#edit').click();
		await expect(page.locator('#edit-menu')).toHaveCount(0);
		await page.locator('#view').hover();
		await page.waitForTimeout(200);
		await expect(page.locator('[role="menu"]')).toHaveCount(0);
	});

	test('a click on another trigger while a menu is open closes every menu [old-mbar-2]', async ({ page }) => {
		await page.locator('#file').click();
		await page.locator('#edit').hover();
		await page.locator('#view').hover();
		await expect(page.locator('#view-menu')).toBeVisible();

		await page.locator('#file').click();
		await expect(page.locator('[role="menu"]')).toHaveCount(0);
		for (const id of ['#file', '#edit', '#view']) {
			await expect(page.locator(id)).toHaveAttribute('aria-expanded', 'false');
		}
	});

	test('ArrowRight and ArrowLeft in an open menu move to the neighbouring menu and wrap [mb-22, mb-24, old-mbar-1]', async ({
		page,
	}) => {
		await page.locator('#file').click();
		await expect(page.locator('#file-menu')).toBeVisible();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#edit-menu')).toBeVisible();
		await expect(page.locator('#file-menu')).toHaveCount(0);
		await expect(page.locator('#edit-menu')).toBeFocused();
		await expect(page.locator('[data-highlighted]')).toHaveCount(0);
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#undo')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#view-menu')).toBeVisible();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#file-menu')).toBeVisible();
		await expect(page.locator('#view-menu')).toHaveCount(0);
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#view-menu')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.locator('#view')).toBeFocused();
	});

	test('a submenu opens with ArrowRight and closes with ArrowLeft, and ArrowRight on its item opens the next menu [mb-18, mb-20, mb-21, old-mbar-1]', async ({
		page,
	}) => {
		await page.locator('#file').focus();
		await page.keyboard.press('Enter');
		await page.locator('#share').focus();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#share-menu')).toBeVisible();
		await expect(page.locator('#email')).toBeFocused();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#share-menu')).toHaveCount(0);
		await expect(page.locator('#share')).toBeFocused();
		await expect(page.locator('#file-menu')).toBeVisible();

		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#email')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#edit-menu')).toBeVisible();
		await expect(page.locator('#share-menu')).toHaveCount(0);
		await expect(page.locator('#file-menu')).toHaveCount(0);
	});

	test('a submenu opens on hover, and hovering another trigger closes the menu with its submenu [mb-9, mb-10]', async ({
		page,
	}) => {
		await page.locator('#file').click();
		await page.locator('#share').hover();
		await expect(page.locator('#share-menu')).toBeVisible();
		await page.locator('#email').hover();
		await page.locator('#edit').hover();
		await expect(page.locator('#edit-menu')).toBeVisible();
		await expect(page.locator('#share-menu')).toHaveCount(0);
		await expect(page.locator('#file-menu')).toHaveCount(0);
	});

	test('an item closes the menu and returns focus to its trigger, a press outside closes it, and Tab moves on', async ({
		page,
	}) => {
		const menu = page.locator('#file-menu');
		await page.locator('#file').click();
		await page.locator('#new-window').click();
		await expect(menu).toHaveCount(0);
		await expect(page.locator('#file')).toBeFocused();

		await page.locator('#file').click();
		await expect(menu).toBeVisible();
		await page.locator('#incognito').click({ force: true });
		await page.waitForTimeout(200);
		await expect(menu).toBeVisible();
		await page.mouse.click(10, 10);
		await expect(menu).toHaveCount(0);

		await page.locator('#file').focus();
		await page.keyboard.press('Enter');
		await expect(page.locator('#new-tab')).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(menu).toHaveCount(0);
		await expect(page.locator('#after')).toBeFocused();
	});

	test('checkbox and radio items change and keep the menu open', async ({ page }) => {
		await page.locator('#view').click();
		await expect(page.locator('#bookmarks')).toHaveAttribute('role', 'menuitemcheckbox');
		await expect(page.locator('#bookmarks')).toHaveAttribute('aria-checked', 'true');
		await page.locator('#full-urls').click();
		await expect(page.locator('#full-urls')).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('#comfortable')).toHaveAttribute('aria-checked', 'true');
		await page.locator('#compact').click();
		await expect(page.locator('#compact')).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('#comfortable')).toHaveAttribute('aria-checked', 'false');
		await expect(page.locator('#view-menu')).toBeVisible();
	});
});

test.describe('menubar-next variants', () => {
	test('a disabled trigger is not a tab stop and is skipped by the arrow keys and by hover [mb-43]', async ({
		page,
	}) => {
		await gotoStory(page, 'menubar-next--disabled-trigger');
		await expect(page.locator('#file')).toBeDisabled();
		await expect(page.locator('#file')).toHaveAttribute('tabindex', '-1');
		await expect(page.locator('#edit')).toHaveAttribute('tabindex', '0');
		await checkA11y(page, undefined, a11yRules);

		await page.locator('#edit').focus();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#view')).toBeFocused();
		await page.keyboard.press('Home');
		await expect(page.locator('#edit')).toBeFocused();

		await page.locator('#edit').click();
		await expect(page.locator('#edit-menu')).toBeVisible();
		await page.locator('#file').hover({ force: true });
		await page.waitForTimeout(200);
		await expect(page.locator('#file-menu')).toHaveCount(0);
		await expect(page.locator('#edit-menu')).toBeVisible();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#view-menu')).toBeVisible();
	});

	test('a vertical bar moves with ArrowDown and ArrowUp and opens its menus to the right with ArrowRight [mb-36, mb-37, mb-38]', async ({
		page,
	}) => {
		await gotoStory(page, 'menubar-next--vertical');
		await expect(page.locator('#bar')).toHaveAttribute('aria-orientation', 'vertical');
		await checkA11y(page, undefined, a11yRules);
		await page.locator('#file').focus();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#edit')).toBeFocused();
		await page.keyboard.press('ArrowUp');
		await expect(page.locator('#file')).toBeFocused();
		await expect(page.locator('[role="menu"]')).toHaveCount(0);
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('[role="menu"]')).toHaveCount(0);

		await page.keyboard.press('ArrowRight');
		const menu = page.locator('#file-menu');
		await expect(menu).toBeVisible();
		await expect(menu).toHaveAttribute('data-side', 'inline-end');
		await expect(page.locator('#new-tab')).toBeFocused();
		await settled(menu);
		const triggerBox = await page.locator('#file').boundingBox();
		const box = await menu.boundingBox();
		if (!triggerBox || !box) throw new Error('No box');
		expect(box.x).toBeGreaterThanOrEqual(triggerBox.x + triggerBox.width - 1);

		await page.keyboard.press('ArrowLeft');
		await expect(menu).toHaveCount(0);
		await expect(page.locator('#file')).toBeFocused();

		await page.locator('#file').click();
		await page.locator('#edit').hover();
		await expect(page.locator('#edit-menu')).toBeVisible();
		await expect(menu).toHaveCount(0);
	});

	test('in a right-to-left page ArrowLeft moves to the next trigger and menu, and a submenu opens to the left', async ({
		page,
	}) => {
		await gotoStory(page, 'menubar-next--right-to-left');
		await checkA11y(page, undefined, a11yRules);
		const file = await page.locator('#rtl-file').boundingBox();
		const edit = await page.locator('#rtl-edit').boundingBox();
		if (!file || !edit) throw new Error('No box');
		expect(edit.x).toBeLessThan(file.x);

		await page.locator('#rtl-file').focus();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#rtl-edit')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#rtl-file')).toBeFocused();

		await page.keyboard.press('Enter');
		await expect(page.locator('#rtl-new')).toBeFocused();
		await expect(page.locator('#rtl-file-menu')).toHaveAttribute('dir', 'rtl');
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#rtl-edit-menu')).toBeVisible();
		await expect(page.locator('#rtl-file-menu')).toHaveCount(0);
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#rtl-file-menu')).toBeVisible();

		await page.locator('#rtl-share').focus();
		await page.keyboard.press('ArrowLeft');
		const sub = page.locator('#rtl-share-menu');
		await expect(sub).toBeVisible();
		await expect(sub).toHaveAttribute('data-side', 'inline-end');
		await expect(sub).not.toHaveAttribute('data-starting-style');
		const item = await page.locator('#rtl-share').boundingBox();
		const box = await sub.boundingBox();
		if (!item || !box) throw new Error('No box');
		expect(box.x + box.width, 'the submenu opens to the left of its item').toBeLessThanOrEqual(item.x + 1);
		await expect(page.locator('#rtl-email')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(sub).toHaveCount(0);
		await expect(page.locator('#rtl-share')).toBeFocused();
	});
});
