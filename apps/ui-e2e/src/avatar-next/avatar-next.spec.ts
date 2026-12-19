import { checkA11y, expect, gotoStory, test } from '../support';

// shadcn's muted group count text fails colour-contrast; helm keeps shadcn's colours, and the page check still
// counts it (see "Known shadcn contrast failures" in tools/ratchet/README.md).
const shadcnColours = { rules: { 'color-contrast': { enabled: false } } };

declare global {
	interface Window {
		__fallback: { inserted: number | null; painted: number | null };
	}
}

const HIDDEN = 'hidden';
const VISIBLE = 'visible';

test.describe('avatar-next', () => {
	test('shows the picture and hides the fallback once the picture has loaded [av-2, av-20, ngav-4, ngav-16]', async ({
		page,
	}) => {
		await gotoStory(page, 'avatar-next--default');
		const avatar = page.locator('#avatar');
		const image = avatar.locator('img');

		await expect(avatar).toHaveAttribute('data-status', 'loaded');
		await expect(image).toHaveCSS('visibility', VISIBLE);
		await expect(image).not.toHaveAttribute('aria-hidden');
		await expect(image).not.toHaveAttribute('data-starting-style');
		await expect(avatar.locator('[data-slot="avatar-fallback"]')).toHaveCSS('visibility', HIDDEN);
		await expect(page.getByRole('img', { name: 'Profile picture' })).toBeVisible();
		await checkA11y(page, '#avatar');
	});

	test('supports the size input on the styled avatar [old-av-44]', async ({ page }) => {
		await gotoStory(page, 'avatar-next--default', { args: 'size:lg' });
		await expect(page.locator('#avatar')).toHaveAttribute('data-size', 'lg');
		await expect(page.getByRole('img', { name: 'Profile picture' })).toBeVisible();
	});

	test('keeps the fallback and hides the picture from everyone when it cannot be loaded [av-3, av-21, av-32, ngav-17]', async ({
		page,
	}) => {
		await gotoStory(page, 'avatar-next--broken-image');
		const avatar = page.locator('#avatar');
		const image = avatar.locator('img');

		await expect(avatar).toHaveAttribute('data-status', 'error');
		await expect(image).toHaveAttribute('data-error', '');
		await expect(image).toHaveAttribute('aria-hidden', 'true');
		await expect(image).toHaveCSS('visibility', HIDDEN);
		await expect(page.getByText('MT')).toBeVisible();
		await expect(page.getByRole('img')).toHaveCount(0);
		await checkA11y(page, '#avatar');
	});

	test('shows a delayed fallback only after its delay [av-5, ngav-9]', async ({ page }) => {
		const DELAY_MS = 600;
		const FRAME_SLACK_MS = 50;
		// Element Timing reports when the browser first paints the fallback's text. A state the DOM
		// passes through between two Angular passes is never painted, so it does not count.
		await page.addInitScript(() => {
			const record: { inserted: number | null; painted: number | null } = { inserted: null, painted: null };
			window.__fallback = record;
			new PerformanceObserver((list) => {
				for (const entry of list.getEntries()) {
					record.painted ??= (entry as PerformanceEntry & { renderTime: number }).renderTime;
				}
			}).observe({ type: 'element', buffered: true });
			const observer = new MutationObserver(() => {
				const fallback = document.getElementById('fallback');
				if (fallback === null) return;
				record.inserted = performance.now();
				fallback.setAttribute('elementtiming', 'fallback');
				observer.disconnect();
			});
			observer.observe(document, { subtree: true, childList: true });
		});
		await gotoStory(page, 'avatar-next--delayed-fallback');
		const fallback = page.locator('#fallback');

		await expect(fallback).toHaveCSS('visibility', VISIBLE);
		const record = await page.evaluate(async () => {
			const read = () => window.__fallback;
			while (read().painted === null) await new Promise((resolve) => requestAnimationFrame(resolve));
			return read();
		});
		test.info().annotations.push({ type: 'fallback', description: JSON.stringify(record) });
		if (record.inserted === null || record.painted === null) throw new Error('the fallback was not recorded');
		expect(
			record.painted - record.inserted,
			'its text is first painted only once the delay has passed',
		).toBeGreaterThanOrEqual(DELAY_MS - FRAME_SLACK_MS);
		await checkA11y(page, '#avatar');
	});

	test('goes back to loading when the source changes, and resolves from the new picture [av-26, av-33, av-39]', async ({
		page,
	}) => {
		let release: () => void = () => undefined;
		const held = new Promise<void>((resolve) => {
			release = resolve;
		});
		await page.route('**/assets/mountains.jpg', async (route) => {
			await held;
			await route.continue();
		});
		await gotoStory(page, 'avatar-next--source-change');
		const avatar = page.locator('#switching');
		const image = avatar.locator('img');
		const fallback = avatar.locator('[data-slot="avatar-fallback"]');
		const statuses = page.locator('#statuses');

		await expect(avatar).toHaveAttribute('data-status', 'loaded');
		await expect(fallback).toHaveCSS('visibility', HIDDEN);

		await page.locator('#other').click();
		await expect(avatar).toHaveAttribute('data-status', 'loading');
		await expect(image).toHaveAttribute('data-loading', '');
		await expect(image).toHaveAttribute('aria-hidden', 'true');
		await expect(image).not.toHaveAttribute('data-ending-style');
		await expect(fallback).toHaveCSS('visibility', VISIBLE);

		release();
		await expect(avatar).toHaveAttribute('data-status', 'loaded');
		await expect(image).toHaveCSS('visibility', VISIBLE);
		await expect(fallback).toHaveCSS('visibility', HIDDEN);
		await expect(statuses).toHaveText(/loaded loading loaded$/);

		await page.locator('#missing').click();
		await expect(avatar).toHaveAttribute('data-status', 'error');
		await expect(fallback).toHaveCSS('visibility', VISIBLE);
		await expect(statuses).toHaveText(/loaded loading loaded loading error$/);
	});

	test('shows the fallback again when a loaded picture is removed [av-4, old-av-11]', async ({ page }) => {
		await gotoStory(page, 'avatar-next--source-change');
		const avatar = page.locator('#switching');

		await expect(avatar).toHaveAttribute('data-status', 'loaded');
		await page.locator('#remove').click();
		await expect(avatar).toHaveAttribute('data-status', 'idle');
		await expect(avatar.locator('img')).toHaveCount(0);
		await expect(page.getByText('MT')).toBeVisible();
	});

	test('lays out a group with a badge and a count [ng-av-8]', async ({ page }) => {
		await gotoStory(page, 'avatar-next--group');
		const group = page.locator('#group');

		await expect(group.locator('[data-slot="avatar"]')).toHaveCount(3);
		await expect(group.locator('[data-slot="avatar-badge"]')).toBeVisible();
		await expect(group.locator('[data-slot="avatar-group-count"]')).toHaveText('+3');
		await checkA11y(page, '#group', shadcnColours);
	});
});
