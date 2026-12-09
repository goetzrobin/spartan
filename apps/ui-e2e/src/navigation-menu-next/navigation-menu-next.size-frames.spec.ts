import type { Page } from '@playwright/test';
import { type AnimationStepper, expect, FRAME_MS, gotoStory, stepAnimationFrames, test } from '../support';

interface Frame {
	readonly width: number;
	readonly height: number;
	readonly left: number;
	readonly top: number;
	readonly listBottom: number;
	readonly switched: boolean;
	readonly at: number;
}

// The animations run on a stepped clock (`stepAnimationFrames`): every sample is exactly one 60 Hz
// frame later than the one before, so the numbers do not depend on how fast the machine paints.
const SETTLE_FRAMES = 42;
const TOLERANCE = 1;
const INTERRUPT_AFTER_FRAMES = 7;
const MAX_STEP = 32;

// Samples every frame after it is painted, until `settle` frames after the switch to Docs. With
// `interruptAfter`, the clock is held that many frames after the switch, so the test can switch
// back at exactly that point.
async function record(page: Page, settle: number, interruptAfter?: number): Promise<void> {
	await stepAnimationFrames(page);
	await page.evaluate(
		({ settle, interruptAfter }) => {
			const frames: Frame[] = [];
			const state = { frames, done: false };
			(window as unknown as { __sizeFrames: typeof state }).__sizeFrames = state;
			const stepper = (window as unknown as { __stepper: AnimationStepper }).__stepper;
			let switchedAt: number | null = null;
			let interrupted = false;
			stepper.afterPaint.push((frame, time) => {
				if (state.done) return;
				const popup = document.getElementById('popup');
				const list = document.getElementById('list');
				const switched = document.getElementById('docs')?.hasAttribute('data-popup-open') ?? false;
				if (popup !== null && list !== null) {
					const box = popup.getBoundingClientRect();
					frames.push({
						width: box.width,
						height: box.height,
						left: box.left,
						top: box.top,
						listBottom: list.getBoundingClientRect().bottom,
						switched,
						at: time,
					});
				}
				if (switched) switchedAt ??= frame;
				if (switchedAt === null) return;
				if (!interrupted && interruptAfter !== undefined && frame - switchedAt === interruptAfter) {
					interrupted = true;
					stepper.held = true;
				}
				if (frame - switchedAt >= settle) {
					state.done = true;
					stepper.running = false;
				}
			});
		},
		{ settle, interruptAfter },
	);
}

async function frames(page: Page): Promise<Frame[]> {
	type State = { frames: Frame[]; done: boolean };
	await page.waitForFunction(() => (window as unknown as { __sizeFrames: State }).__sizeFrames.done);
	return page.evaluate(() => (window as unknown as { __sizeFrames: State }).__sizeFrames.frames);
}

const steps = (values: readonly number[]) => values.slice(1).map((value, index) => value - (values[index] ?? value));
const backward = (values: readonly number[], towards: number) =>
	steps(values).filter((step) => Math.sign(step) === -Math.sign(towards)).length;

function perFrame(frames: readonly Frame[], values: readonly number[]): number[] {
	const gaps = steps(frames.map((frame) => frame.at));
	return steps(values).map((step, index) => step / Math.max(1, Math.round((gaps[index] ?? FRAME_MS) / FRAME_MS)));
}

test.describe('navigation-menu-next popup size, frame by frame', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'navigation-menu-next--default');
	});

	test('a content switch goes from the old size to the new one in one direction, with no jump, and stays under the list', async ({
		page,
	}) => {
		const popup = page.locator('#popup');
		await page.locator('#products').hover();
		await expect(page.locator('#analytics')).toBeVisible();
		await expect(popup).not.toHaveAttribute('data-starting-style');
		await expect.poll(() => popup.evaluate((element) => element.getAnimations().length)).toBe(0);
		const from = await popup.boundingBox();
		if (from === null) throw new Error('no popup before the switch');

		await record(page, SETTLE_FRAMES);
		await page.locator('#docs').hover();
		const all = await frames(page);
		const first = all.findIndex((frame) => frame.switched);
		expect(first, 'the frames start before the switch').toBeGreaterThan(0);
		const after = all.slice(first);
		const to = after.at(-1);
		if (to === undefined) throw new Error('no frame after the switch');

		const widths = after.map((frame) => frame.width);
		const heights = after.map((frame) => frame.height);
		const numbers = {
			frames: after.length,
			from: { width: from.width, height: from.height },
			to: { width: to.width, height: to.height },
			firstFrame: { width: widths[0], height: heights[0] },
			largestWidthStep: Math.max(...perFrame(after, widths).map(Math.abs)),
			largestHeightStep: Math.max(...perFrame(after, heights).map(Math.abs)),
			backwardWidthSteps: backward(widths, to.width - from.width),
			backwardHeightSteps: backward(heights, to.height - from.height),
			framesBetween: widths.filter((width) => width > from.width + TOLERANCE && width < to.width - TOLERANCE).length,
			gaps: [...new Set(after.map((frame) => Math.round(frame.top - frame.listBottom)))],
		};
		test.info().annotations.push({ type: 'numbers', description: JSON.stringify(numbers) });
		console.log(`size frames: ${JSON.stringify(numbers)}`);

		expect(to.width, 'the two contents differ in width').not.toBeCloseTo(from.width, 0);
		expect(Math.abs((widths[0] ?? Number.NaN) - from.width), 'the first frame is still at the old width').toBeLessThan(
			Math.abs(to.width - from.width) / 4,
		);
		expect(
			Math.abs((heights[0] ?? Number.NaN) - from.height),
			'the first frame is still at the old height',
		).toBeLessThan(Math.abs(to.height - from.height) / 4);
		expect(numbers.backwardWidthSteps, 'the width never moves back').toBe(0);
		expect(numbers.backwardHeightSteps, 'the height never moves back').toBe(0);
		expect(numbers.framesBetween, 'several frames are between the two sizes').toBeGreaterThanOrEqual(3);
		expect(numbers.largestWidthStep, 'no frame jumps by more than a third of the width change').toBeLessThanOrEqual(
			Math.abs(to.width - from.width) / 3,
		);
		expect(numbers.largestHeightStep, 'no frame jumps by more than a third of the height change').toBeLessThanOrEqual(
			Math.abs(to.height - from.height) / 3,
		);
		const low = (a: number, b: number) => Math.min(a, b) - TOLERANCE;
		const high = (a: number, b: number) => Math.max(a, b) + TOLERANCE;
		expect(
			after.filter(
				(frame) =>
					frame.width < low(from.width, to.width) ||
					frame.width > high(from.width, to.width) ||
					frame.height < low(from.height, to.height) ||
					frame.height > high(from.height, to.height),
			),
			'no frame is outside the range between the old and the new size',
		).toEqual([]);
		expect(numbers.gaps, 'the popup keeps the same distance to the list in every frame').toHaveLength(1);
		const lefts = after.map((frame) => frame.left);
		expect(
			backward(lefts, (lefts.at(-1) ?? 0) - (lefts[0] ?? 0)),
			'the popup moves towards its new trigger and never back',
		).toBe(0);
	});

	test('a switch back in the middle of a switch goes on from the size on screen, with no jump', async ({ page }) => {
		const popup = page.locator('#popup');
		await page.locator('#products').hover();
		await expect(page.locator('#analytics')).toBeVisible();
		await expect(popup).not.toHaveAttribute('data-starting-style');
		await expect.poll(() => popup.evaluate((element) => element.getAnimations().length)).toBe(0);
		const from = await popup.boundingBox();
		if (from === null) throw new Error('no popup before the switch');

		await record(page, SETTLE_FRAMES + INTERRUPT_AFTER_FRAMES, INTERRUPT_AFTER_FRAMES);
		await page.locator('#docs').hover();
		await page.waitForFunction(() => (window as unknown as { __stepper: AnimationStepper }).__stepper.held);
		await page.locator('#products').hover();
		await expect(page.locator('#products')).toHaveAttribute('data-popup-open', '');
		await page.evaluate(() => {
			(window as unknown as { __stepper: AnimationStepper }).__stepper.held = false;
		});
		const all = await frames(page);
		const after = all.slice(all.findIndex((frame) => frame.switched));
		const widths = after.map((frame) => frame.width);
		const heights = after.map((frame) => frame.height);
		const turn = widths.indexOf(Math.max(...widths));
		const numbers = {
			frames: after.length,
			from: { width: from.width, height: from.height },
			widest: Math.max(...widths),
			end: { width: widths.at(-1), height: heights.at(-1) },
			largestWidthStep: Math.max(...perFrame(after, widths).map(Math.abs)),
			largestHeightStep: Math.max(...perFrame(after, heights).map(Math.abs)),
			backwardStepsWhileGrowing: steps(widths.slice(0, turn + 1)).filter((step) => step < -TOLERANCE).length,
			backwardStepsWhileShrinking: steps(widths.slice(turn)).filter((step) => step > TOLERANCE).length,
			gaps: [...new Set(after.map((frame) => Math.round(frame.top - frame.listBottom)))],
		};
		test.info().annotations.push({ type: 'numbers', description: JSON.stringify(numbers) });
		console.log(`interrupted size frames: ${JSON.stringify(numbers)}`);

		expect(numbers.widest, 'the switch back starts before the first switch has finished').toBeGreaterThan(from.width);
		expect(
			Math.abs((numbers.end.width ?? Number.NaN) - from.width),
			'it ends at the width it started from',
		).toBeLessThanOrEqual(TOLERANCE);
		expect(
			Math.abs((numbers.end.height ?? Number.NaN) - from.height),
			'it ends at the height it started from',
		).toBeLessThanOrEqual(TOLERANCE);
		expect(numbers.largestWidthStep, 'no frame jumps in width').toBeLessThanOrEqual(MAX_STEP);
		expect(numbers.largestHeightStep, 'no frame jumps in height').toBeLessThanOrEqual(MAX_STEP);
		expect(numbers.backwardStepsWhileGrowing, 'it only grows until it turns').toBe(0);
		expect(numbers.backwardStepsWhileShrinking, 'it only shrinks after it turned').toBe(0);
		expect(numbers.gaps, 'the popup keeps the same distance to the list in every frame').toHaveLength(1);
	});
});
