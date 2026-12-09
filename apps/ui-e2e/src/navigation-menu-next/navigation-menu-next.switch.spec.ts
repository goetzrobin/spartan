import type { Page } from '@playwright/test';
import { type AnimationStepper, expect, gotoStory, moveMouseTo, stepAnimationFrames, test } from '../support';

const SETTLE_FRAMES = 36;

interface SwitchFrame {
	left: number;
	width: number;
	direction: string | null;
	old: 'gone' | 'shown' | 'ending';
	next: number | null;
}

// Runs the animations on a stepped clock (`stepAnimationFrames`), so every sample is exactly one
// 60 Hz frame after the one before, and samples each frame after it is painted until `settle`
// frames after the new content appeared.
async function recordSwitchFrames(page: Page, settle: number): Promise<void> {
	await stepAnimationFrames(page);
	await page.evaluate((settle) => {
		const frames: SwitchFrame[] = [];
		const record = { frames, done: false };
		(window as unknown as { __switchFrames: typeof record }).__switchFrames = record;
		const stepper = (window as unknown as { __stepper: AnimationStepper }).__stepper;
		const content = (id: string): HTMLElement | null =>
			document.getElementById(id)?.closest<HTMLElement>('[data-slot=navigation-menu-content]') ?? null;
		let switchedAt: number | null = null;
		stepper.afterPaint.push((frame) => {
			if (record.done) return;
			const popup = document.getElementById('popup');
			const old = content('analytics');
			const next = content('guide');
			if (popup !== null) {
				const box = popup.getBoundingClientRect();
				frames.push({
					left: Math.round(box.left),
					width: Math.round(box.width),
					direction: popup.getAttribute('data-activation-direction'),
					old: old === null ? 'gone' : old.hasAttribute('data-ending-style') ? 'ending' : 'shown',
					next: next === null ? null : Number(getComputedStyle(next).opacity),
				});
			}
			if (next !== null) switchedAt ??= frame;
			if (switchedAt !== null && frame - switchedAt >= settle) {
				record.done = true;
				stepper.running = false;
			}
		});
	}, settle);
}

async function switchFrames(page: Page): Promise<SwitchFrame[]> {
	type Record = { frames: SwitchFrame[]; done: boolean };
	await page.waitForFunction(() => (window as unknown as { __switchFrames: Record }).__switchFrames.done);
	return page.evaluate(() => (window as unknown as { __switchFrames: Record }).__switchFrames.frames);
}

interface Switch {
	from: number;
	to: number;
	before: SwitchFrame[];
	after: SwitchFrame[];
}

async function switchProductsToDocs(page: Page): Promise<Switch> {
	const popup = page.locator('#popup');
	await moveMouseTo(page, '#products');
	await expect(page.locator('#analytics')).toBeVisible();
	await expect(popup).not.toHaveAttribute('data-starting-style');
	await expect(popup).toHaveCSS('opacity', '1');
	await page.waitForTimeout(500);
	const from = (await popup.boundingBox())?.x ?? NaN;
	const to = (await page.locator('#docs').boundingBox())?.x ?? NaN;

	await recordSwitchFrames(page, SETTLE_FRAMES);
	await moveMouseTo(page, '#docs');
	const frames = await switchFrames(page);
	test.info().annotations.push({ type: 'frames', description: JSON.stringify(frames) });
	const switched = frames.findIndex((frame) => frame.next !== null);
	expect(switched, 'the frames start before the switch').toBeGreaterThan(0);
	return { from, to, before: frames.slice(0, switched), after: frames.slice(switched) };
}

test.describe('navigation-menu-next switch animation', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'navigation-menu-next--default');
	});

	test('switching triggers moves and resizes the popup over several frames instead of jumping', async ({ page }) => {
		const { from, to, before, after } = await switchProductsToDocs(page);
		const start = before.at(-1);
		const end = after.at(-1);
		expect(start?.left).toBeCloseTo(from, -1);
		expect(end?.left).toBeCloseTo(to, -1);
		if (start === undefined || end === undefined) return;

		const lefts = [start, ...after].map((frame) => frame.left);
		const widths = [start, ...after].map((frame) => frame.width);
		const step = (values: number[]) =>
			Math.max(...values.slice(1).map((value, index) => Math.abs(value - (values[index] ?? value))));
		expect(
			lefts.filter((left) => left > start.left + 2 && left < end.left - 2).length,
			'the popup is between the two triggers for several frames',
		).toBeGreaterThanOrEqual(3);
		expect(step(widths), 'no frame changes the width by more than half of the change').toBeLessThanOrEqual(
			Math.abs(end.width - start.width) / 2,
		);
		expect(step(lefts), 'no frame moves the popup by more than half of the way').toBeLessThanOrEqual(
			Math.abs(end.left - start.left) / 2,
		);
		expect(end).toMatchObject({ old: 'gone', next: 1 });
	});

	test('switching triggers keeps the old content while it fades out and fades the new content in [navsrc-1, navsrc-2]', async ({
		page,
	}) => {
		const { from, after } = await switchProductsToDocs(page);
		expect(after[0], 'the old content is still shown, ending, in the first frame after the switch').toMatchObject({
			old: 'ending',
		});
		expect(after[0]?.next, 'the new content starts transparent').toBeLessThan(1);
		expect(
			after.filter((frame) => frame.next === 1 && Math.abs(frame.left - from) < 2),
			'no frame shows the new content at full opacity at the old position',
		).toEqual([]);
	});
});

interface CloseFrame {
	popup: 'gone' | 'shown' | 'ending';
	content: 'gone' | 'open' | 'closed';
	starting: boolean;
	position: string | null;
}

// Samples each frame after it is painted, on the stepped clock of `stepAnimationFrames`, until the
// popup is removed.
async function recordCloseFrames(page: Page): Promise<void> {
	await stepAnimationFrames(page);
	await page.evaluate(() => {
		const frames: CloseFrame[] = [];
		const record = { frames, done: false };
		(window as unknown as { __closeFrames: typeof record }).__closeFrames = record;
		const stepper = (window as unknown as { __stepper: AnimationStepper }).__stepper;
		stepper.afterPaint.push(() => {
			if (record.done) return;
			const popup = document.getElementById('popup');
			const content =
				document.getElementById('analytics')?.closest<HTMLElement>('[data-slot=navigation-menu-content]') ?? null;
			frames.push({
				popup: popup === null ? 'gone' : popup.hasAttribute('data-ending-style') ? 'ending' : 'shown',
				content: content === null ? 'gone' : content.hasAttribute('data-closed') ? 'closed' : 'open',
				starting: content?.hasAttribute('data-starting-style') ?? false,
				position: content === null ? null : getComputedStyle(content).position,
			});
			if (popup === null) {
				record.done = true;
				stepper.running = false;
			}
		});
	});
}

async function closeFrames(page: Page): Promise<CloseFrame[]> {
	type Record = { frames: CloseFrame[]; done: boolean };
	await page.waitForFunction(() => (window as unknown as { __closeFrames: Record }).__closeFrames.done);
	return page.evaluate(() => (window as unknown as { __closeFrames: Record }).__closeFrames.frames);
}

test.describe('navigation-menu-next close animation', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'navigation-menu-next--default');
	});

	test('a content whose exit ends before the popup exit never starts again while the popup closes', async ({
		page,
	}) => {
		await page.addStyleTag({ content: '[data-slot=navigation-menu-content] { transition: none !important; }' });
		const popup = page.locator('#popup');
		await page.locator('#products').click();
		await expect(page.locator('#analytics')).toBeVisible();
		await expect(popup).not.toHaveAttribute('data-starting-style');
		await expect(popup).toHaveCSS('opacity', '1');

		await recordCloseFrames(page);
		await page.keyboard.press('Escape');
		const frames = await closeFrames(page);
		test.info().annotations.push({ type: 'frames', description: JSON.stringify(frames) });

		expect(
			frames.filter((frame) => frame.popup === 'ending').length,
			'the popup runs its exit over several frames',
		).toBeGreaterThan(1);
		expect(
			frames.filter((frame) => frame.content === 'closed' && frame.starting),
			'no frame shows the closing content with data-starting-style',
		).toEqual([]);
		expect(
			frames.filter((frame) => frame.content === 'closed' && frame.position !== 'absolute'),
			'the closing content stays out of the flow while it is rendered',
		).toEqual([]);
	});
});
