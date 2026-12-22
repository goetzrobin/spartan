import { expect, gotoStory, test } from '../support';

// Playwright hides scrollbars in headless Chromium. Without this switch they are classic ones that take up space.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

test.describe('popover-next--near-viewport-edge with a real scrollbar beside it', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'popover-next--near-viewport-edge');
		await page.evaluate(() => {
			const box = document.createElement('div');
			box.id = 'scroller';
			box.style.cssText =
				'position: fixed; left: 220px; bottom: 20px; width: 200px; height: 200px; box-sizing: border-box; padding: 100px 0 0 120px; overflow: scroll';
			const content = box.appendChild(document.createElement('div'));
			content.style.cssText = 'width: 1000px; height: 1000px';
			const host = document.body.appendChild(document.createElement('div'));
			host.id = 'host';
			host.style.cssText = 'position: fixed; z-index: 10; left: 20px; bottom: 20px; width: 400px; height: 200px';
			host.attachShadow({ mode: 'open' }).appendChild(box);
			for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
				document.addEventListener(
					type,
					(event) => {
						const target = event.composedPath()[0];
						host.dataset['events'] = `${host.dataset['events'] ?? ''}${type}:${target === box ? 'box' : 'content'} `;
					},
					{ capture: true },
				);
			}
		});
		await page.locator('#edge-trigger').click();
		await expect(page.locator('#edge-trigger')).toHaveAttribute('aria-expanded', 'true');
		await page.locator('#host').evaluate((host) => {
			(host as HTMLElement).dataset['events'] = '';
		});
	});

	for (const bar of ['vertical', 'horizontal'] as const) {
		test(`a press on a ${bar} scrollbar sends no click and closes nothing, a press on its padding closes`, async ({
			page,
		}) => {
			const host = page.locator('#host');
			const { x, y, beside, below } = await page.locator('#scroller').evaluate((box) => {
				const { left, top, width, height } = box.getBoundingClientRect();
				return { x: left, y: top, beside: width - box.clientWidth, below: height - box.clientHeight };
			});
			expect(beside).toBeGreaterThan(0);
			expect(below).toBeGreaterThan(0);

			if (bar === 'vertical') await page.mouse.click(x + 200 - beside / 2, y + 100);
			else await page.mouse.click(x + 100, y + 200 - below / 2);

			await expect(host).toHaveAttribute('data-events', 'pointerdown:box mousedown:box pointerup:box mouseup:box ');
			await expect(page.locator('#edge-trigger')).toHaveAttribute('aria-expanded', 'true');

			await page.mouse.click(x + 60, y + 50);
			await expect(host).toHaveAttribute('data-events', /click:box $/);
			await expect(page.locator('#edge-trigger')).toHaveAttribute('aria-expanded', 'false');
		});
	}
});
