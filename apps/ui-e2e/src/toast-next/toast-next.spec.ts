import type { Page } from '@playwright/test';
import { checkA11y, expect, gotoStory, settle, test } from '../support';

const A11Y = { rules: { 'page-has-heading-one': { enabled: false }, 'landmark-one-main': { enabled: false } } };

function toasts(page: Page) {
	return page.locator('[data-slot="toast"]');
}

function open(page: Page) {
	return page.locator('[data-slot="toast"]:not([data-ending-style])');
}

async function show(page: Page, times = 1): Promise<void> {
	for (let index = 0; index < times; index++) await page.getByTestId('show').click();
	await settle(page);
}

test.describe('toast-next', () => {
	test.beforeAll(async ({ browser }) => {
		const page = await browser.newPage();
		await gotoStory(page, 'toast-next--default');
		await page.close();
	});

	test.describe('Default, on a clock the test moves', () => {
		test.beforeEach(async ({ page }) => {
			await page.clock.install();
			await gotoStory(page, 'toast-next--default');
			await page.clock.pauseAt(Date.now() + 60_000);
		});

		test.afterEach(async ({ page }) => {
			await page.clock.resume();
		});

		test('closes a toast on its own after 5 seconds, not before', async ({ page }) => {
			await page.getByTestId('show').click();
			await page.clock.runFor(100);
			await expect(toasts(page)).toHaveCount(1);
			await page.clock.runFor(4800);
			await expect(toasts(page)).toHaveCount(1);
			await expect(toasts(page).first()).not.toHaveAttribute('data-ending-style');
			await page.clock.runFor(200);
			await expect(open(page)).toHaveCount(0);
			await page.clock.resume();
			await expect(toasts(page)).toHaveCount(0);
		});

		test('pauses the timers while the stack is hovered and resumes them once the pointer leaves', async ({ page }) => {
			await page.getByTestId('show').click();
			await page.clock.runFor(100);
			await toasts(page).first().hover();
			await page.clock.runFor(6000);
			await expect(toasts(page)).toHaveCount(1);
			await expect(toasts(page).first()).not.toHaveAttribute('data-ending-style');
			await page.mouse.move(5, 5);
			await page.clock.runFor(4700);
			await expect(toasts(page)).toHaveCount(1);
			await expect(toasts(page).first()).not.toHaveAttribute('data-ending-style');
			await page.clock.runFor(400);
			await expect(open(page)).toHaveCount(0);
			await page.clock.resume();
			await expect(toasts(page)).toHaveCount(0);
		});
	});

	test.describe('Default', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'toast-next--default');
		});

		test('shows a toast in a polite live region', async ({ page }) => {
			await show(page);
			const viewport = page.getByRole('region', { name: 'Notifications' });
			await expect(viewport).toHaveAttribute('aria-live', 'polite');
			await expect(toasts(page)).toHaveCount(1);
			await expect(page.getByRole('dialog', { name: 'Event has been created' })).toBeVisible();
			await checkA11y(page, undefined, A11Y);
		});

		test('stacks toasts with the newest in front and expands the stack on hover', async ({ page }) => {
			await show(page, 3);
			await expect(toasts(page)).toHaveCount(3);
			await expect(toasts(page).nth(0)).toHaveCSS('--toast-index', '0');
			await expect(toasts(page).nth(2)).toHaveCSS('--toast-index', '2');
			const viewport = page.getByRole('region', { name: 'Notifications' });
			await expect(viewport).not.toHaveAttribute('data-expanded');
			const front = await toasts(page).nth(0).boundingBox();
			const back = await toasts(page).nth(2).boundingBox();
			expect(front !== null && back !== null && back.y < front.y).toBe(true);
			await toasts(page).nth(0).hover();
			await expect(viewport).toHaveAttribute('data-expanded', '');
			await expect(toasts(page).nth(2)).toHaveAttribute('data-expanded', '');
		});

		test('dismisses a toast swiped down past the threshold, and keeps one swiped too little', async ({ page }) => {
			await show(page);
			const box = await toasts(page).first().boundingBox();
			if (box === null) throw new Error('the toast has no box');
			const viewport = page.viewportSize();
			if (viewport === null) throw new Error('the page has no viewport size');
			const x = box.x + box.width / 2;
			const y = box.y + 10;
			expect(y + 90).toBeLessThan(viewport.height);
			await page.mouse.move(x, y);
			await page.mouse.down();
			await page.mouse.move(x, y + 10, { steps: 2 });
			await page.mouse.move(x, y + 25, { steps: 2 });
			await page.mouse.up();
			await expect(toasts(page)).toHaveCount(1);
			await page.mouse.move(x, y);
			await page.mouse.down();
			await page.mouse.move(x, y + 30, { steps: 4 });
			await expect(toasts(page).first()).toHaveAttribute('data-swiping', '');
			await page.mouse.move(x, y + 90, { steps: 4 });
			await page.mouse.up();
			await expect(toasts(page).first()).toHaveAttribute('data-swipe-direction', 'down');
			await expect(toasts(page)).toHaveCount(0);
		});

		test('closes a toast with its close button', async ({ page }) => {
			await show(page);
			await toasts(page).first().hover();
			await page.getByRole('button', { name: 'Close' }).click();
			await expect(toasts(page)).toHaveCount(0);
		});

		test('gets focused when F6 is pressed [toast-182]', async ({ page }) => {
			await show(page);
			await page.keyboard.press('F6');
			await expect(page.getByRole('region', { name: 'Notifications' })).toBeFocused();
			await page.keyboard.press('Tab');
			await expect(toasts(page).first()).toBeFocused();
			await page.keyboard.press('Escape');
			await expect(toasts(page)).toHaveCount(0);
		});
	});

	test.describe('WithAction, on a clock the test moves', () => {
		test.beforeEach(async ({ page }) => {
			await page.clock.install();
			await gotoStory(page, 'toast-next--with-action');
			await page.clock.pauseAt(Date.now() + 60_000);
		});

		test.afterEach(async ({ page }) => {
			await page.clock.resume();
		});

		test('keeps a toast with timeout 0 open and closes it from its action', async ({ page }) => {
			await page.getByTestId('show').click();
			await page.clock.runFor(5500);
			await expect(toasts(page)).toHaveCount(1);
			await expect(toasts(page).first()).not.toHaveAttribute('data-ending-style');
			await page.getByRole('button', { name: 'Undo' }).click();
			await page.clock.runFor(100);
			await expect(open(page)).toHaveCount(0);
			await page.clock.resume();
			await expect(toasts(page)).toHaveCount(0);
		});
	});
});
