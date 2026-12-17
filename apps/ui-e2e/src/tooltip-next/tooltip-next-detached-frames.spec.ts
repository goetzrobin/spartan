import type { Page } from '@playwright/test';
import { expect, gotoStory, test } from '../support';

interface Box {
	readonly x: number;
	readonly y: number;
	readonly w: number;
	readonly h: number;
}

interface Frame {
	readonly frame: number;
	readonly open: boolean;
	readonly describedBy: string | null;
	readonly text: string;
	readonly popup: Box | null;
	readonly trigger: Box;
	readonly arrow: Box | null;
}

const SIDE_OFFSET = 4;
const TOLERANCE = 1;
const SAMPLED_FRAMES = 45;
const POINTER_STEPS = 6;

function sample(page: Page, row: string): Promise<void> {
	return page.evaluate((row) => {
		const box = (element: Element | null) => {
			if (element === null) return null;
			const rect = element.getBoundingClientRect();
			return { x: rect.x, y: rect.y, w: rect.width, h: rect.height };
		};
		const frames: unknown[] = [];
		(window as unknown as { __frames: unknown[] }).__frames = frames;
		let frame = 0;
		const snap = (index: number) => {
			const trigger = document.getElementById(`${row}-bravo`);
			if (trigger === null) return;
			frames.push({
				frame: index,
				open: trigger.hasAttribute('data-popup-open'),
				describedBy: trigger.getAttribute('aria-describedby'),
				text: (document.getElementById(`${row}-text`)?.textContent ?? '').trim(),
				popup: box(document.getElementById(`${row}-tooltip`)),
				trigger: box(trigger),
				arrow: box(document.getElementById(`${row}-arrow`)),
			});
		};
		const loop = () => {
			frame += 1;
			const index = frame;
			setTimeout(() => snap(index));
			requestAnimationFrame(loop);
		};
		requestAnimationFrame(loop);
	}, row);
}

async function switchToBravo(page: Page, row: string): Promise<Frame[]> {
	const save = page.locator(`#${row}-save`);
	const bravo = page.locator(`#${row}-bravo`);
	const tooltip = page.locator(`#${row}-tooltip`);
	await save.hover();
	await expect(tooltip).toBeVisible();
	await expect.poll(() => tooltip.evaluate((element) => element.getAnimations().length)).toBe(0);
	await sample(page, row);
	const to = await bravo.boundingBox();
	if (to === null) throw new Error('nothing to hover');
	await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: POINTER_STEPS });
	await expect(bravo).toHaveAttribute('data-popup-open', '');
	await expect
		.poll(() => page.evaluate(() => (window as unknown as { __frames: unknown[] }).__frames.length))
		.toBeGreaterThan(SAMPLED_FRAMES);
	const frames = await page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames);
	const first = frames.findIndex((frame) => frame.open);
	expect(first).toBeGreaterThan(-1);
	return frames.slice(first);
}

function gap(frame: Frame): number {
	const popup = frame.popup;
	if (popup === null) return Number.NaN;
	return Math.max(frame.trigger.y - (popup.y + popup.h), popup.y - (frame.trigger.y + frame.trigger.h));
}

function arrowCentre(frame: Frame): number {
	if (frame.arrow === null) return Number.NaN;
	return frame.arrow.x + frame.arrow.w / 2;
}

test.describe('tooltip-next detached triggers, frame by frame', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'tooltip-next--detached-triggers-near-edge');
	});

	test('switches text, aria and position in the same frame', async ({ page }) => {
		const [switched] = await switchToBravo(page, 'centre');
		expect(switched.text).toMatch(/^Bravo/);
		expect(switched.describedBy).toBe('centre-tooltip');
		expect(Math.abs(gap(switched) - SIDE_OFFSET)).toBeLessThanOrEqual(TOLERANCE);
	});

	test('near the right edge the popup has its final size by the frame after the switch, a constant gap and the arrow on the trigger', async ({
		page,
	}) => {
		const frames = await switchToBravo(page, 'edge');
		const [switched] = frames;
		const final = frames.at(-1);
		if (final?.popup === null || final === undefined) throw new Error('no popup in the last frame');
		expect(switched.text).toMatch(/^Bravo/);
		expect(switched.describedBy).toBe('edge-tooltip');
		const sizes = frames.slice(1).map((frame) => ({ frame: frame.frame, w: frame.popup?.w, h: frame.popup?.h }));
		expect(sizes).toEqual(sizes.map((size) => ({ ...size, w: final.popup?.w, h: final.popup?.h })));
		const gaps = frames.map((frame) => ({ frame: frame.frame, gap: Math.round(gap(frame)) }));
		expect(gaps).toEqual(gaps.map((entry) => ({ ...entry, gap: SIDE_OFFSET })));
		for (const frame of frames) {
			const centre = arrowCentre(frame);
			expect(centre, `arrow in frame ${frame.frame}`).toBeGreaterThanOrEqual(frame.trigger.x);
			expect(centre, `arrow in frame ${frame.frame}`).toBeLessThanOrEqual(frame.trigger.x + frame.trigger.w);
		}
	});
});
