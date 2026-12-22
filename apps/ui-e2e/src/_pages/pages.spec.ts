import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, EXPLORER_COUNTS, gotoStory, recordA11y, STORY_ROOT, test, ZONELESS } from '../support';

type TestPage = { id: string; route: string };

const manifest = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../test-pages.json');
const pages: TestPage[] = JSON.parse(readFileSync(manifest, 'utf8')).pages;
const only = process.env['VERIFY_TITLES']?.split(',').filter(Boolean);
const selected = only ? pages.filter((page) => only.includes(page.id.split('--')[0])) : pages;

const NETWORK_NOISE = /Failed to load resource|net::ERR_/;
const LONGEST_TIMER_THAT_FIRES_MS = 2500;

// The last test of this file ends on the explorer's overview.
test.use({ finalScreenshotMask: EXPLORER_COUNTS });

test.describe('test pages render without errors', () => {
	for (const { id } of selected) {
		test(id, async ({ page }) => {
			const errors: string[] = [];
			page.on('pageerror', (error) => errors.push(String(error)));
			page.on('console', (message) => {
				if (message.type() === 'error' && !NETWORK_NOISE.test(message.text())) errors.push(message.text());
			});

			await page.addInitScript((longestTimerThatFires) => {
				const nativeSetTimeout = window.setTimeout.bind(window);
				const nativeSetInterval = window.setInterval.bind(window);
				const neverFires = () => nativeSetTimeout(() => undefined, 0);
				window.setTimeout = ((handler: TimerHandler, delay?: number, ...rest: unknown[]) =>
					(delay ?? 0) > longestTimerThatFires
						? neverFires()
						: nativeSetTimeout(handler, delay, ...rest)) as typeof window.setTimeout;
				window.setInterval = ((handler: TimerHandler, delay?: number, ...rest: unknown[]) =>
					(delay ?? 0) > longestTimerThatFires
						? neverFires()
						: nativeSetInterval(handler, delay, ...rest)) as typeof window.setInterval;
			}, LONGEST_TIMER_THAT_FIRES_MS);

			await gotoStory(page, id);
			await recordA11y(page, STORY_ROOT);

			expect(errors, `${id} logged errors while rendering`).toEqual([]);
		});
	}
});

test('the build runs with zone.js, or without it when VERIFY_ZONELESS is set', async ({ page }) => {
	await page.goto('/test');
	await page.locator(`${STORY_ROOT}[data-test-ready]`).waitFor();
	expect(await page.evaluate(() => 'Zone' in window)).toBe(!ZONELESS);
});
