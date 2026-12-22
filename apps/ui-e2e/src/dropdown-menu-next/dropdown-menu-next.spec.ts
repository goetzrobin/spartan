import { checkA11y, expect, gotoStory, recordSubmenuFrames, submenuFrames, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
		region: { enabled: false },
	},
};

test.describe('dropdown-menu-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'dropdown-menu-next--default');
	});

	test('opens on click below the start of the trigger, with the menu roles and no item highlighted [old-menu-4]', async ({
		page,
	}) => {
		const trigger = page.locator('#account');
		const menu = page.locator('#account-menu');
		await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await trigger.click();
		await expect(menu).toBeVisible();
		await expect(menu).not.toHaveAttribute('data-starting-style');
		await expect(menu).toHaveAttribute('role', 'menu');
		await expect(menu).toHaveAttribute('data-side', 'bottom');
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await expect(trigger).toHaveAttribute('aria-controls', 'account-menu');
		await expect(menu).toBeFocused();
		await expect(page.locator('#profile')).toHaveAttribute('role', 'menuitem');
		await checkA11y(page, undefined, a11yRules);

		const triggerBox = await trigger.boundingBox();
		const box = await menu.boundingBox();
		if (!triggerBox || !box) throw new Error('No box');
		expect(Math.abs(box.x - triggerBox.x)).toBeLessThanOrEqual(1);
		expect(Math.abs(box.y - (triggerBox.y + triggerBox.height) - 4)).toBeLessThanOrEqual(1);
	});

	test('opens with Enter on the first item and with ArrowUp on the last, and Escape returns focus to the trigger [old-menu-5]', async ({
		page,
	}) => {
		const trigger = page.locator('#account');
		await trigger.focus();
		await page.keyboard.press('Enter');
		await expect(page.locator('#profile')).toBeFocused();
		await expect(page.locator('#profile')).toHaveAttribute('data-highlighted', '');
		await page.keyboard.press('Escape');
		await expect(page.locator('#account-menu')).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await page.keyboard.press('ArrowUp');
		await expect(page.locator('#logout')).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(page.locator('#account-menu')).toHaveCount(0);

		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#profile')).toBeFocused();
	});

	test('moves with the arrow keys through disabled items, wraps, jumps with Home and End and finds an item by typing', async ({
		page,
	}) => {
		await page.locator('#account').focus();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#profile')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#billing')).toBeFocused();
		await page.keyboard.press('End');
		await expect(page.locator('#logout')).toBeFocused();
		await page.keyboard.press('ArrowUp');
		await expect(page.locator('#api')).toBeFocused();
		await expect(page.locator('#api')).toHaveAttribute('aria-disabled', 'true');
		await page.keyboard.press('Home');
		await expect(page.locator('#profile')).toBeFocused();
		await page.keyboard.press('ArrowUp');
		await expect(page.locator('#logout')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#profile')).toBeFocused();
		await page.keyboard.press('s');
		await expect(page.locator('#settings')).toBeFocused();
	});

	test('an item closes the menu on click and on Enter, and a disabled item does neither', async ({ page }) => {
		const menu = page.locator('#account-menu');
		await page.locator('#account').click();
		await page.locator('#billing').click();
		await expect(menu).toHaveCount(0);
		await expect(page.locator('#account')).toBeFocused();

		await page.keyboard.press('Enter');
		await expect(page.locator('#profile')).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(menu).toHaveCount(0);

		await page.locator('#account').click();
		await expect(menu).toBeVisible();
		await page.locator('#api').click({ force: true });
		await page.waitForTimeout(200);
		await expect(menu).toBeVisible();
		await page.locator('#api').focus();
		await page.keyboard.press('Enter');
		await page.waitForTimeout(200);
		await expect(menu).toBeVisible();
	});

	test('the pointer highlights the item under it', async ({ page }) => {
		await page.locator('#account').click();
		await page.locator('#settings').hover();
		await expect(page.locator('#settings')).toHaveAttribute('data-highlighted', '');
		await expect(page.locator('#settings')).toBeFocused();
		await page.locator('#billing').hover();
		await expect(page.locator('#billing')).toHaveAttribute('data-highlighted', '');
		await expect(page.locator('#settings')).not.toHaveAttribute('data-highlighted');
	});

	test('a press outside closes the menu, and Tab moves on to the next control', async ({ page }) => {
		const menu = page.locator('#account-menu');
		await page.locator('#account').click();
		await expect(menu).toBeVisible();
		await page.mouse.click(10, 10);
		await expect(menu).toHaveCount(0);

		await page.locator('#account').focus();
		await page.keyboard.press('Enter');
		await expect(page.locator('#profile')).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(menu).toHaveCount(0);
		await expect(page.locator('#after')).toBeFocused();
	});

	test('a backdrop covers the page while the menu is open', async ({ page }) => {
		await page.locator('#account').click();
		await expect(page.locator('#account-menu')).toBeVisible();
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(1);
		await page.keyboard.press('Escape');
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);
	});
});

test.describe('dropdown-menu-next items', () => {
	test('checkbox and radio items change and keep the menu open', async ({ page }) => {
		await gotoStory(page, 'dropdown-menu-next--checkbox-and-radio');
		await page.locator('#view').click();
		const menu = page.locator('#view-menu');
		await expect(menu).toBeVisible();
		await expect(menu).not.toHaveAttribute('data-starting-style');

		const statusBar = page.locator('#status-bar');
		await expect(statusBar).toHaveAttribute('role', 'menuitemcheckbox');
		await expect(statusBar).toHaveAttribute('aria-checked', 'true');
		await expect(statusBar.locator('hlm-dropdown-menu-checkbox-item-indicator')).toHaveCSS('opacity', '1');
		await expect(page.locator('#panel').locator('hlm-dropdown-menu-checkbox-item-indicator')).toHaveCSS('opacity', '0');
		await checkA11y(page, undefined, a11yRules);

		await statusBar.click();
		await expect(statusBar).toHaveAttribute('aria-checked', 'false');
		await page.locator('#panel').focus();
		await page.keyboard.press('Space');
		await expect(page.locator('#panel')).toHaveAttribute('aria-checked', 'true');
		await page.locator('#activity-bar').click({ force: true });
		await expect(page.locator('#activity-bar')).toHaveAttribute('aria-checked', 'false');

		const bottom = page.locator('#position-bottom');
		const right = page.locator('#position-right');
		await expect(bottom).toHaveAttribute('role', 'menuitemradio');
		await expect(bottom).toHaveAttribute('aria-checked', 'true');
		await right.click();
		await expect(right).toHaveAttribute('aria-checked', 'true');
		await expect(bottom).toHaveAttribute('aria-checked', 'false');
		await expect(menu).toBeVisible();
	});
});

test.describe('dropdown-menu-next submenus', () => {
	test('a submenu opens on hover beside its trigger, stays open on the way to it and closes with the whole menu on an item click [old-menu-4, old-menu-7]', async ({
		page,
	}) => {
		await gotoStory(page, 'dropdown-menu-next--submenu');
		await page.locator('#team').click();
		await expect(page.locator('#team-menu')).not.toHaveAttribute('data-starting-style');
		const invite = page.locator('#invite');
		const submenu = page.locator('#invite-menu');
		await expect(invite).toHaveAttribute('aria-haspopup', 'menu');
		await expect(invite).toHaveAttribute('aria-expanded', 'false');
		await invite.hover();
		await expect(submenu).toBeVisible();
		await expect(submenu).not.toHaveAttribute('data-starting-style');
		await expect(invite).toHaveAttribute('aria-expanded', 'true');
		await expect(submenu).toHaveAttribute('data-side', 'inline-end');
		await checkA11y(page, undefined, a11yRules);

		const item = await invite.boundingBox();
		const box = await submenu.boundingBox();
		if (!item || !box) throw new Error('No box');
		expect(Math.abs(box.x - (item.x + item.width))).toBeLessThanOrEqual(1);
		expect(Math.abs(box.y - (item.y - 4))).toBeLessThanOrEqual(1);

		await page.locator('#link').hover();
		await page.waitForTimeout(300);
		await expect(submenu).toBeVisible();
		await page.locator('#message').click();
		await expect(submenu).toHaveCount(0);
		await expect(page.locator('#team-menu')).toHaveCount(0);
	});

	test('a submenu is beside its trigger on the right from the first frame it shows, opened by key or by hover', async ({
		page,
	}) => {
		await gotoStory(page, 'dropdown-menu-next--submenu');
		await page.locator('#team').focus();
		await page.keyboard.press('Enter');
		await expect(page.locator('#team-menu')).not.toHaveAttribute('data-starting-style');
		await page.keyboard.press('ArrowDown');
		await recordSubmenuFrames(page, '#invite-menu', '#invite');
		await page.keyboard.press('ArrowRight');
		const byKey = await submenuFrames(page);
		expect(byKey.length).toBeGreaterThan(0);
		for (const frame of byKey) {
			expect(frame).toEqual({ side: 'inline-end', left: frame.triggerRight, triggerRight: frame.triggerRight });
		}

		await page.keyboard.press('Escape');
		await page.keyboard.press('Escape');
		await expect(page.locator('#team-menu')).toHaveCount(0);
		await page.locator('#team').click();
		await expect(page.locator('#team-menu')).not.toHaveAttribute('data-starting-style');
		await recordSubmenuFrames(page, '#invite-menu', '#invite');
		await page.locator('#invite').hover();
		const byHover = await submenuFrames(page);
		expect(byHover.length).toBeGreaterThan(0);
		for (const frame of byHover) {
			expect(frame).toEqual({ side: 'inline-end', left: frame.triggerRight, triggerRight: frame.triggerRight });
		}
	});

	test('a sibling item closes the submenu when the pointer moves onto it [old-menu-8]', async ({ page }) => {
		await gotoStory(page, 'dropdown-menu-next--submenu');
		await page.locator('#team').click();
		await page.locator('#invite').hover();
		await expect(page.locator('#invite-menu')).toBeVisible();
		await page.locator('#members').hover();
		await expect(page.locator('#invite-menu')).toHaveCount(0);
		await expect(page.locator('#team-menu')).toBeVisible();
	});

	test('a submenu opened with ArrowRight closes, and the menu stays open, when the pointer moves onto a sibling item [old-menu-9]', async ({
		page,
	}) => {
		await gotoStory(page, 'dropdown-menu-next--submenu');
		await page.locator('#team').focus();
		await page.keyboard.press('Enter');
		await expect(page.locator('#members')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#invite')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#email')).toBeFocused();
		await expect(page.locator('#invite-menu')).not.toHaveAttribute('data-starting-style');

		await page.locator('#new-team').hover();
		await expect(page.locator('#invite-menu')).toHaveCount(0);
		await expect(page.locator('#team-menu')).toBeVisible();
		await expect(page.locator('#team')).toHaveAttribute('aria-expanded', 'true');
		await expect(page.locator('#new-team')).toBeFocused();
	});

	test('ArrowRight opens a submenu on its first item, ArrowLeft closes it, and Escape closes one level [old-menu-5]', async ({
		page,
	}) => {
		await gotoStory(page, 'dropdown-menu-next--nested-submenus');
		await page.locator('#file').focus();
		await page.keyboard.press('Enter');
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#share')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#share-link')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#export')).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(page.locator('#export-pdf')).toBeFocused();
		await expect(page.locator('#export-menu')).not.toHaveAttribute('data-starting-style');
		await checkA11y(page, undefined, a11yRules);

		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#export-menu')).toHaveCount(0);
		await expect(page.locator('#export')).toBeFocused();
		await expect(page.locator('#share-menu')).toBeVisible();

		await page.keyboard.press('Escape');
		await expect(page.locator('#share-menu')).toHaveCount(0);
		await expect(page.locator('#share')).toBeFocused();
		await expect(page.locator('#file-menu')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.locator('#file-menu')).toHaveCount(0);
		await expect(page.locator('#file')).toBeFocused();
	});

	test('an item three levels deep closes every level', async ({ page }) => {
		await gotoStory(page, 'dropdown-menu-next--nested-submenus');
		await page.locator('#file').click();
		await page.locator('#share').hover();
		await expect(page.locator('#share-menu')).toBeVisible();
		await page.locator('#export').hover();
		await expect(page.locator('#export-menu')).toBeVisible();
		await page.locator('#export-png').click();
		await expect(page.locator('#export-menu')).toHaveCount(0);
		await expect(page.locator('#share-menu')).toHaveCount(0);
		await expect(page.locator('#file-menu')).toHaveCount(0);
	});

	test('in a right-to-left page the submenu opens to the left, with ArrowLeft, and closes with ArrowRight', async ({
		page,
	}) => {
		await gotoStory(page, 'dropdown-menu-next--right-to-left');
		await page.locator('#rtl-trigger').focus();
		await page.keyboard.press('Enter');
		await expect(page.locator('#rtl-menu')).toHaveAttribute('dir', 'rtl');
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#rtl-invite')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await page.waitForTimeout(200);
		await expect(page.locator('#rtl-invite-menu')).toHaveCount(0);
		await page.keyboard.press('ArrowLeft');
		const submenu = page.locator('#rtl-invite-menu');
		await expect(page.locator('#rtl-email')).toBeFocused();
		await expect(submenu).not.toHaveAttribute('data-starting-style');
		await expect(submenu).toHaveAttribute('data-side', 'inline-end');
		await checkA11y(page, undefined, a11yRules);

		const item = await page.locator('#rtl-invite').boundingBox();
		const box = await submenu.boundingBox();
		if (!item || !box) throw new Error('No box');
		expect(Math.abs(box.x + box.width - item.x)).toBeLessThanOrEqual(1);

		await page.keyboard.press('ArrowRight');
		await expect(submenu).toHaveCount(0);
		await expect(page.locator('#rtl-invite')).toBeFocused();
	});
});

test.describe('dropdown-menu-next in a dialog', () => {
	test('Escape and an item click close the menu and leave the dialog open [menu-641, ngmenu-60]', async ({ page }) => {
		await gotoStory(page, 'dropdown-menu-next--in-dialog');
		await page.locator('#open-dialog').click();
		const dialog = page.locator('#dialog');
		await expect(dialog).toBeVisible();
		const trigger = page.locator('#dialog-trigger');
		const menu = page.locator('#dialog-menu');
		await trigger.click();
		await expect(menu).toBeVisible();
		await expect(menu).not.toHaveAttribute('data-starting-style');
		await checkA11y(page, undefined, a11yRules);
		const triggerBox = await trigger.boundingBox();
		const box = await menu.boundingBox();
		if (!triggerBox || !box) throw new Error('No box');
		expect(Math.abs(box.x - triggerBox.x)).toBeLessThanOrEqual(1);
		expect(Math.abs(box.y - (triggerBox.y + triggerBox.height) - 4)).toBeLessThanOrEqual(1);

		await page.keyboard.press('Escape');
		await expect(menu).toHaveCount(0);
		await expect(dialog).toBeVisible();
		await expect(trigger).toBeFocused();

		await page.keyboard.press('Enter');
		await expect(page.locator('#rename')).toBeFocused();
		await page.locator('#archive').click();
		await expect(menu).toHaveCount(0);
		await expect(dialog).toBeVisible();

		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
	});
});

test.describe('dropdown-menu-next with a filter', () => {
	test('filters by typing with the focus on the input, runs the highlighted item, and resets on close', async ({
		page,
	}) => {
		await gotoStory(page, 'dropdown-menu-next--filter');
		const trigger = page.locator('#actions');
		const menu = page.locator('#actions-menu');
		const input = page.locator('#actions-filter');
		await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
		await trigger.click();
		await expect(input).toBeFocused();
		await expect(menu).not.toHaveAttribute('data-starting-style');
		await expect(menu).toHaveAttribute('role', 'dialog');
		await expect(page.locator('#actions-clear')).toBeHidden();
		await checkA11y(page, undefined, a11yRules);

		await page.keyboard.type('re');
		await expect(page.locator('#rename')).toBeVisible();
		await expect(page.locator('#new-file')).toBeHidden();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#rename')).toHaveAttribute('data-highlighted', '');
		await expect(input).toHaveAttribute('aria-activedescendant', 'rename');
		await expect(input).toBeFocused();
		await expect(page.locator('#rename')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
		await checkA11y(page, undefined, a11yRules);

		await page.keyboard.type('zz');
		await expect(menu).toContainText('No actions found.');
		await page.locator('#actions-clear').click();
		await expect(input).toHaveValue('');
		await expect(input).toBeFocused();
		await expect(page.locator('#new-file')).toBeVisible();

		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('Enter');
		await expect(menu).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});
});
