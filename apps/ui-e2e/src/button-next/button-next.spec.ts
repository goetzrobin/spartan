import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

// shadcn's destructive button text fails colour-contrast; helm keeps shadcn's colours, and the page check still
// counts it (see "Known shadcn contrast failures" in tools/ratchet/README.md).
const shadcnColours = { rules: { 'color-contrast': { enabled: false } } };

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

test.describe('button-next', () => {
	test('every variant renders, and the keyboard focus is shown [ngbtn-20]', async ({ page }) => {
		await gotoStory(page, 'button-next--default');
		await checkA11y(page, STORY_ROOT, shadcnColours);
		const button = page.locator('#default');
		await expect(button).toHaveAttribute('type', 'button');
		await expect(button).toHaveAttribute('data-slot', 'button');
		await button.focus();
		await page.keyboard.press('Tab');
		await expect(page.locator('#destructive')).toBeFocused();
		await expect(page.locator('#destructive')).toHaveAttribute('data-focus-visible', '');

		const ghost = page.locator('#ghost');
		await expect(ghost).toHaveCSS('background-color', TRANSPARENT);
		await ghost.hover();
		await expect(ghost).not.toHaveCSS('background-color', TRANSPARENT);
	});

	test('a disabled button cannot be focused or clicked [btn-5]', async ({ page }) => {
		await gotoStory(page, 'button-next--disabled');
		await checkA11y(page, STORY_ROOT);
		const disabled = page.locator('#disabled');
		await expect(disabled).toBeDisabled();
		await expect(disabled).toHaveAttribute('data-disabled', '');
		await expect(disabled).toHaveCSS('opacity', '0.5');
		await disabled.click({ force: true });
		await expect(page.locator('#clicks')).toHaveText('Clicks: 0');
	});

	test('a button that is focusable when disabled keeps its tab stop and ignores clicks [btn-7, ng-btn-10]', async ({
		page,
	}) => {
		await gotoStory(page, 'button-next--disabled');
		const focusable = page.locator('#focusable');
		await expect(focusable).toHaveAttribute('aria-disabled', 'true');
		await expect(focusable).not.toHaveAttribute('disabled');
		await expect(focusable).toHaveCSS('opacity', '0.5');

		await page.locator('#before').focus();
		await page.keyboard.press('Tab');
		await expect(focusable).toBeFocused();
		await page.keyboard.press('Enter');
		await page.keyboard.press('Space');
		await focusable.click({ force: true });
		await expect(page.locator('#clicks')).toHaveText('Clicks: 0');
		await expect(focusable).toBeFocused();

		await page.keyboard.press('Tab');
		await expect(page.locator('#after')).toBeFocused();
	});

	test('a disabled link cannot be followed [ng-btn-2]', async ({ page }) => {
		await gotoStory(page, 'button-next--disabled');
		const link = page.locator('#disabled-link');
		await expect(link).toHaveAttribute('aria-disabled', 'true');
		await expect(link).toHaveAttribute('tabindex', '-1');
		const before = page.url();
		await link.click({ force: true });
		expect(page.url()).toBe(before);
	});

	test('a span with nativeButton false is a button: Enter and Space click it [btn-3]', async ({ page }) => {
		await gotoStory(page, 'button-next--non-native');
		await checkA11y(page, STORY_ROOT);
		const span = page.getByRole('button', { name: 'Span button' });
		await expect(span).toHaveAttribute('tabindex', '0');
		await span.focus();
		await page.keyboard.press('Enter');
		await page.keyboard.press('Space');
		await expect(page.locator('#clicks')).toHaveText('Clicks: 2');
	});

	test('a link with nativeButton false is a button: Space follows it [btn-2]', async ({ page }) => {
		// The link's `#link-button-target` resolves against the app's base URL, so following it leaves the
		// story and loads the docs home page, which takes seconds to render. The URL changes when that load
		// starts, so the test used to end, and take its final screenshot, on a half-loaded page. What the
		// link leads to is not what is tested, so a page of one heading stands in for it.
		await page.route(
			(url) => url.pathname === '/',
			(route) =>
				route.fulfill({
					contentType: 'text/html',
					body: '<!doctype html><title>Link target</title><h1 id="link-button-target">Link target</h1>',
				}),
		);
		await gotoStory(page, 'button-next--non-native');
		const link = page.getByRole('button', { name: 'Link button' });
		await link.focus();
		await page.keyboard.press('Space');
		await expect(page).toHaveURL(/#link-button-target$/);
		await expect(page.getByRole('heading', { name: 'Link target' })).toBeVisible();
	});

	test('a pending button ignores clicks and keeps focus [ngbtn-42, ngbtn-48]', async ({ page }) => {
		await gotoStory(page, 'button-next--pending');
		await checkA11y(page, STORY_ROOT);
		const save = page.locator('#save');
		await save.click();
		await expect(save).toHaveAttribute('data-pending', '');
		await expect(save).toHaveAttribute('aria-disabled', 'true');
		await expect(save).toBeFocused();
		await save.click({ force: true });
		await expect(page.locator('#saves')).toHaveText('Saves: 1');
		await checkA11y(page, STORY_ROOT);

		await page.locator('#done').click();
		await expect(save).not.toHaveAttribute('data-pending');
		await save.click();
		await expect(page.locator('#saves')).toHaveText('Saves: 2');
	});
});
