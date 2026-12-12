import type { JSHandle, Locator, Page } from '@playwright/test';
import { checkA11y, expect, gotoStory, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

const MAX_TABS = 20;
const SLIDE_PX = 40;
const SIDE_MAX_WIDTH = 384;
const CLOSE_INSET = 12;
const SIDES = ['top', 'right', 'bottom', 'left'] as const;
type Side = (typeof SIDES)[number];

interface Frame {
	readonly x: number;
	readonly y: number;
	readonly opacity: number;
	readonly open: boolean;
	readonly starting: boolean;
	readonly ending: boolean;
	readonly side: string | null;
}

async function tabTo(page: Page, target: Locator): Promise<void> {
	for (let presses = 0; presses < MAX_TABS; presses++) {
		if (await target.evaluate((element) => element === document.activeElement)) return;
		await page.keyboard.press('Tab');
	}
	await expect(target).toBeFocused();
}

async function atRest(sheet: Locator): Promise<void> {
	await expect
		.poll(() =>
			sheet.evaluate((element) => !element.hasAttribute('data-starting-style') && element.getAnimations().length === 0),
		)
		.toBe(true);
}

async function recordFrames(page: Page, id: string): Promise<void> {
	await page.evaluate((sheetId) => {
		const frames: Frame[] = [];
		(window as unknown as { sheetFrames: Frame[] }).sheetFrames = frames;
		const sample = () => {
			const sheet = document.getElementById(sheetId);
			if (sheet !== null) {
				const style = getComputedStyle(sheet);
				const [x = 0, y = 0] = style.translate === 'none' ? [] : style.translate.split(' ').map(parseFloat);
				frames.push({
					x,
					y,
					opacity: Number(style.opacity),
					open: sheet.hasAttribute('data-open'),
					starting: sheet.hasAttribute('data-starting-style'),
					ending: sheet.hasAttribute('data-ending-style'),
					side: sheet.getAttribute('data-side'),
				});
			}
			requestAnimationFrame(sample);
		};
		requestAnimationFrame(sample);
	}, id);
}

interface ExitTransition {
	readonly property: string;
	readonly playState: AnimationPlayState;
	readonly from: string;
	readonly to: string;
}

interface ExitRecord {
	readonly transitions: ExitTransition[];
	readonly events: string[];
}

/** Records the sheet's exit transitions as it starts closing, and when each settles relative to its removal. */
function recordExit(page: Page, id: string): Promise<JSHandle<ExitRecord>> {
	return page.evaluateHandle((sheetId) => {
		const sheet = document.getElementById(sheetId);
		if (sheet === null) throw new Error(`#${sheetId} is not in the page`);
		const record: ExitRecord = { transitions: [], events: [] };
		new MutationObserver(() => {
			if (!sheet.hasAttribute('data-ending-style') || record.transitions.length > 0) return;
			for (const animation of sheet.getAnimations()) {
				if (!(animation instanceof CSSTransition) || !(animation.effect instanceof KeyframeEffect)) continue;
				const property = animation.transitionProperty;
				const [from, to] = animation.effect.getKeyframes();
				record.transitions.push({
					property,
					playState: animation.playState,
					from: String(from[property]),
					to: String(to[property]),
				});
				animation.finished.then(
					() => record.events.push(`finished ${property}`),
					() => record.events.push(`cancelled ${property}`),
				);
			}
		}).observe(sheet, { attributes: true, attributeFilter: ['data-ending-style'] });
		new MutationObserver(() => {
			if (!sheet.isConnected && !record.events.includes('removed')) record.events.push('removed');
		}).observe(document.body, { childList: true, subtree: true });
		return record;
	}, id);
}

function translation(value: string): Pick<Frame, 'x' | 'y'> {
	const [x = 0, y = 0] = value === 'none' ? [] : value.split(' ').map(parseFloat);
	return { x, y };
}

function frames(page: Page): Promise<Frame[]> {
	return page.evaluate(() => (window as unknown as { sheetFrames: Frame[] }).sheetFrames.splice(0));
}

function offset(frame: Pick<Frame, 'x' | 'y'>, side: Side): number {
	switch (side) {
		case 'top': {
			return 0 - frame.y;
		}
		case 'bottom': {
			return frame.y;
		}
		case 'left': {
			return 0 - frame.x;
		}
		case 'right': {
			return frame.x;
		}
	}
}

async function box(locator: Locator) {
	const rect = await locator.boundingBox();
	if (rect === null) throw new Error('nothing to measure');
	return rect;
}

function viewport(page: Page) {
	const size = page.viewportSize();
	if (size === null) throw new Error('no viewport');
	return size;
}

test.describe('sheet-next default', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'sheet-next--default');
	});

	test('click on trigger should open, click on close should close, click outside should close [old-sheet-4, sheet-17, sheet-21, sheet-28]', async ({
		page,
	}) => {
		const trigger = page.locator('#edit-profile');
		const sheet = page.getByRole('dialog', { name: 'Edit profile' });
		await checkA11y(page, undefined, a11yRules);
		await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
		await trigger.click();

		await expect(sheet).toHaveCount(1);
		await expect(sheet).toHaveAttribute(
			'aria-labelledby',
			(await sheet.locator('[data-slot="sheet-title"]').getAttribute('id')) ?? 'no title id',
		);
		await expect(sheet).toHaveAttribute('aria-modal', 'true');
		await expect(sheet).toHaveAttribute('tabindex', '-1');
		await atRest(sheet);
		await checkA11y(page, undefined, a11yRules);

		await sheet.locator('button.spartan-sheet-close').click();
		await expect(sheet).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await trigger.click();
		await expect(sheet).toHaveCount(1);
		await page.mouse.click(10, 10);
		await expect(sheet).toHaveCount(0);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});

	test('tab and enter on trigger should open, enter on close should close, escape should close [old-sheet-5]', async ({
		page,
	}) => {
		const trigger = page.locator('#edit-profile');
		const sheet = page.getByRole('dialog', { name: 'Edit profile' });
		await tabTo(page, trigger);
		await page.keyboard.press('Enter');
		await expect(sheet).toHaveCount(1);
		await expect(sheet).toHaveAttribute('aria-modal', 'true');
		await expect(page.locator('#sheet-name')).toBeFocused();

		await page.keyboard.press('Shift+Tab');
		await expect(sheet.locator('button.spartan-sheet-close')).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(sheet).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await page.keyboard.press('Enter');
		await expect(sheet).toHaveCount(1);
		await page.keyboard.press('Escape');
		await expect(sheet).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});

	test('tab and space on trigger should open, tabs should wrap, space on close should close [old-sheet-6, sheet-26, sheet-27]', async ({
		page,
	}) => {
		const trigger = page.locator('#edit-profile');
		const sheet = page.getByRole('dialog', { name: 'Edit profile' });
		await tabTo(page, trigger);
		await page.keyboard.press('Space');
		await expect(sheet).toHaveCount(1);
		await expect(page.locator('#sheet-name')).toBeFocused();

		for (const id of ['#save', '#close']) {
			await page.keyboard.press('Tab');
			await expect(page.locator(id)).toBeFocused();
		}
		await page.keyboard.press('Tab');
		await expect(sheet.locator('button.spartan-sheet-close')).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(page.locator('#sheet-name')).toBeFocused();

		await tabTo(page, page.locator('#close'));
		await page.keyboard.press('Space');
		await expect(sheet).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await page.keyboard.press('Space');
		await expect(sheet).toHaveCount(1);
		await page.keyboard.press('Escape');
		await expect(sheet).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});

	test('sits against the right edge over a dimmed backdrop, and the page behind it neither scrolls nor answers [sheet-1, sheet-6, sheet-24]', async ({
		page,
	}) => {
		const sheet = page.locator('#profile-sheet');
		await page.locator('#edit-profile').click();
		await expect(sheet).toBeVisible();
		await atRest(sheet);

		const rect = await box(sheet);
		const size = viewport(page);
		expect(rect.x + rect.width).toBeCloseTo(size.width, 0);
		expect(rect.y).toBeCloseTo(0, 0);
		expect(rect.height).toBeCloseTo(size.height, 0);
		expect(rect.width).toBeCloseTo(SIDE_MAX_WIDTH, 0);
		await expect(sheet).toHaveAttribute('data-side', 'right');
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCSS('background-color', /0\.1\)|0\.5\)|0\.3\)/);

		expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');
		await page.mouse.move(100, 300);
		await page.mouse.wheel(0, 400);
		expect(await page.evaluate(() => window.scrollY)).toBe(0);
		expect(await page.locator('#edit-profile').evaluate((element) => element.closest('[inert]') !== null)).toBe(true);

		await page.keyboard.press('Escape');
		await expect(sheet).toHaveCount(0);
		expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
		await page.mouse.wheel(0, 400);
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
	});

	test('shows a close button labelled Close in its top right corner [sheet-7, sheet-8]', async ({ page }) => {
		const sheet = page.locator('#profile-sheet');
		await page.locator('#edit-profile').click();
		await atRest(sheet);
		const close = sheet.getByRole('button', { name: 'Close', exact: true }).and(page.locator('.spartan-sheet-close'));
		await expect(close).toHaveAttribute('data-slot', 'sheet-close');
		const closeBox = await box(close);
		const sheetBox = await box(sheet);
		expect(sheetBox.x + sheetBox.width - (closeBox.x + closeBox.width)).toBeCloseTo(CLOSE_INSET, 0);
		expect(closeBox.y - sheetBox.y).toBeCloseTo(CLOSE_INSET, 0);
		for (const slot of ['sheet-header', 'sheet-title', 'sheet-description', 'sheet-footer']) {
			await expect(sheet.locator(`[data-slot="${slot}"]`)).toHaveCount(1);
		}
		const footer = await box(sheet.locator('[data-slot="sheet-footer"]'));
		expect(footer.y + footer.height).toBeCloseTo(sheetBox.y + sheetBox.height, 0);
	});
});

test.describe('sheet-next sides', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'sheet-next--side');
	});

	for (const side of SIDES) {
		test(`the ${side} sheet sits against the ${side} edge and takes the whole edge [sheet-1, sheet-2, sheet-6]`, async ({
			page,
		}) => {
			const sheet = page.locator(`#sheet-${side}`);
			await page.locator(`#open-${side}`).click();
			await expect(sheet).toBeVisible();
			await expect(sheet).toHaveAttribute('data-side', side);
			await atRest(sheet);
			const rect = await box(sheet);
			const size = viewport(page);
			if (side === 'left' || side === 'right') {
				expect(rect.y).toBeCloseTo(0, 0);
				expect(rect.height).toBeCloseTo(size.height, 0);
				expect(rect.width).toBeCloseTo(SIDE_MAX_WIDTH, 0);
				expect(side === 'left' ? rect.x : rect.x + rect.width).toBeCloseTo(side === 'left' ? 0 : size.width, 0);
			} else {
				expect(rect.x).toBeCloseTo(0, 0);
				expect(rect.width).toBeCloseTo(size.width, 0);
				expect(rect.height).toBeLessThan(size.height / 2);
				expect(side === 'top' ? rect.y : rect.y + rect.height).toBeCloseTo(side === 'top' ? 0 : size.height, 0);
			}
		});

		test(`the ${side} sheet slides in from the ${side} and out to it before it is removed [sheet-5, sheet-19, sheet-32]`, async ({
			page,
		}) => {
			const sheet = page.locator(`#sheet-${side}`);
			await recordFrames(page, `sheet-${side}`);
			await page.locator(`#open-${side}`).click();
			await expect(sheet).toBeVisible();
			await atRest(sheet);
			await expect(sheet).toHaveCSS('opacity', '1');

			const entering = await frames(page);
			const moving = entering.filter((frame) => offset(frame, side) > 0);
			expect(moving.length).toBeGreaterThan(1);
			expect(entering.every((frame) => frame.open && frame.side === side)).toBe(true);
			expect(Math.max(...entering.map((frame) => offset(frame, side)))).toBeLessThanOrEqual(SLIDE_PX);
			expect(Math.min(...moving.map((frame) => frame.opacity))).toBeLessThan(1);
			expect(offset(entering[entering.length - 1], side)).toBe(0);
			const offsets = entering.filter((frame) => !frame.starting).map((frame) => offset(frame, side));
			expect(offsets).toEqual([...offsets].sort((a, b) => b - a));
			expect(entering.every((frame) => (side === 'left' || side === 'right' ? frame.y === 0 : frame.x === 0))).toBe(
				true,
			);

			const exit = await recordExit(page, `sheet-${side}`);
			await page.keyboard.press('Escape');
			await expect(sheet).toHaveCount(0);
			const leaving = (await frames(page)).filter((frame) => frame.ending);
			expect(leaving.every((frame) => !frame.open && frame.side === side)).toBe(true);
			const leavingOffsets = leaving.map((frame) => offset(frame, side));
			expect(leavingOffsets).toEqual([...leavingOffsets].sort((a, b) => a - b));

			const { transitions, events } = await exit.jsonValue();
			const exits = new Map(transitions.map((transition) => [transition.property, transition]));
			expect([...exits.keys()]).toEqual(expect.arrayContaining(['opacity', 'translate']));
			expect(transitions.every((transition) => transition.playState === 'running')).toBe(true);
			const slide = exits.get('translate');
			const fade = exits.get('opacity');
			if (slide === undefined || fade === undefined) throw new Error('the sheet has no exit slide or fade');
			expect([offset(translation(slide.from), side), offset(translation(slide.to), side)]).toEqual([0, SLIDE_PX]);
			expect(translation(slide.to)[side === 'left' || side === 'right' ? 'y' : 'x']).toBe(0);
			expect([Number(fade.from), Number(fade.to)]).toEqual([1, 0]);
			const removal = events.indexOf('removed');
			expect(removal).toBeGreaterThan(-1);
			expect(events.slice(0, removal).sort()).toEqual(
				transitions.map((transition) => `finished ${transition.property}`).sort(),
			);
			await expect(page.locator(`#open-${side}`)).toBeFocused();
		});
	}
});

test.describe('sheet-next parts and options', () => {
	test('one sheet opens on the side its trigger names in its payload [sheet-3]', async ({ page }) => {
		await gotoStory(page, 'sheet-next--trigger-side');
		const sheet = page.locator('#payload-sheet');
		await page.locator('#from-left').click();
		await expect(sheet).toHaveAttribute('data-side', 'left');
		await atRest(sheet);
		expect((await box(sheet)).x).toBeCloseTo(0, 0);
		await page.keyboard.press('Escape');
		await expect(sheet).toHaveCount(0);
		await expect(page.locator('#from-left')).toBeFocused();

		await page.locator('#from-bottom').click();
		await expect(sheet).toHaveAttribute('data-side', 'bottom');
		await atRest(sheet);
		const rect = await box(sheet);
		expect(rect.y + rect.height).toBeCloseTo(viewport(page).height, 0);
		await page.keyboard.press('Escape');
		await expect(page.locator('#from-bottom')).toBeFocused();
	});

	test('has no close button with showCloseButton false, and still closes on Escape and the backdrop [sheet-7]', async ({
		page,
	}) => {
		await gotoStory(page, 'sheet-next--no-close-button');
		const sheet = page.locator('#plain-sheet');
		await page.locator('#open-plain').click();
		await expect(sheet).toBeVisible();
		await expect(sheet.locator('button')).toHaveCount(0);
		await expect(sheet).toBeFocused();
		await atRest(sheet);
		await checkA11y(page, undefined, a11yRules);
		await page.keyboard.press('Escape');
		await expect(sheet).toHaveCount(0);

		await page.locator('#open-plain').click();
		await expect(sheet).toBeVisible();
		await page.mouse.click(10, 10);
		await expect(sheet).toHaveCount(0);
		await expect(page.locator('#open-plain')).toBeFocused();
	});

	test('closes and unmounts while the sheet and a child run animations that never end', async ({ page }) => {
		await gotoStory(page, 'sheet-next--infinite-animation');
		const trigger = page.locator('#open-pulsing');
		const sheet = page.locator('#pulsing-sheet');
		const endless = (element: Element) =>
			element.getAnimations().filter((animation) => animation.effect?.getTiming().iterations === Infinity).length;

		await trigger.click();
		await expect(sheet).toBeVisible();
		await expect.poll(() => sheet.evaluate(endless)).toBe(1);
		await expect.poll(() => page.locator('#pulsing-spinner').evaluate(endless)).toBe(1);
		await page.locator('#close-pulsing').click();
		await expect(sheet).toHaveCount(0);
		await expect(page.locator('[data-brn-popover-backdrop]')).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await trigger.click();
		await expect.poll(() => sheet.evaluate(endless)).toBe(1);
		await page.keyboard.press('Escape');
		await expect(sheet).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});
});

test.describe('sheet-next nested', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'sheet-next--nested');
	});

	test('a sheet in a sheet uses its own side, and Escape closes one at a time [sheet-4, sheet-23]', async ({
		page,
	}) => {
		await page.locator('#open-outer').click();
		await page.locator('#open-inner').click();
		const outer = page.locator('#outer-sheet');
		const inner = page.locator('#inner-sheet');
		await expect(outer).toHaveAttribute('data-side', 'left');
		await expect(inner).toHaveAttribute('data-side', 'bottom');
		await atRest(inner);
		const rect = await box(inner);
		expect(rect.y + rect.height).toBeCloseTo(viewport(page).height, 0);
		expect((await box(outer)).x).toBeCloseTo(0, 0);
		expect(await outer.evaluate((element) => element.closest('[inert]') !== null)).toBe(true);

		await page.keyboard.press('Escape');
		await expect(inner).toHaveCount(0);
		await expect(outer).toBeVisible();
		await expect(page.locator('#open-inner')).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(outer).toHaveCount(0);
		await expect(page.locator('#open-outer')).toBeFocused();
	});

	test('a dialog over a sheet closes first, on the backdrop and on Escape, and leaves the sheet usable [sheet-30]', async ({
		page,
	}) => {
		await page.locator('#open-outer').click();
		await page.locator('#open-dialog-over-sheet').click();
		const sheet = page.locator('#outer-sheet');
		const dialog = page.locator('#dialog-over-sheet');
		await expect(dialog).toBeVisible();
		await expect(dialog).toHaveAttribute('data-nested', '');
		await expect(sheet).toHaveAttribute('data-nested-dialog-open', '');
		await atRest(dialog);

		await page.mouse.click(viewport(page).width - 10, 10);
		await expect(dialog).toHaveCount(0);
		await expect(sheet).toBeVisible();
		await expect(page.locator('#open-dialog-over-sheet')).toBeFocused();
		expect(await sheet.evaluate((element) => element.closest('[inert]') === null)).toBe(true);
		expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');

		await page.keyboard.press('Enter');
		await expect(dialog).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
		await expect(sheet).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(sheet).toHaveCount(0);
		await expect(page.locator('#open-outer')).toBeFocused();
		expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
	});

	test('a sheet over a dialog closes first, on the backdrop and on Escape, and leaves the dialog usable [sheet-29]', async ({
		page,
	}) => {
		await page.locator('#open-dialog').click();
		await page.locator('#open-sheet-over-dialog').click();
		const dialog = page.locator('#lower-dialog');
		const sheet = page.locator('#sheet-over-dialog');
		await expect(sheet).toBeVisible();
		await expect(sheet).toHaveAttribute('data-nested', '');
		await expect(dialog).toHaveAttribute('data-nested-dialog-open', '');
		await atRest(sheet);
		const rect = await box(sheet);
		expect(rect.x + rect.width).toBeCloseTo(viewport(page).width, 0);

		await page.mouse.click(10, 10);
		await expect(sheet).toHaveCount(0);
		await expect(dialog).toBeVisible();
		await expect(page.locator('#open-sheet-over-dialog')).toBeFocused();

		await page.keyboard.press('Enter');
		await expect(sheet).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(sheet).toHaveCount(0);
		await expect(dialog).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
		await expect(page.locator('#open-dialog')).toBeFocused();
	});
});

test.describe('sheet-next right to left', () => {
	test('left is the left edge and right the right edge; only the close button changes corner [sheet-31]', async ({
		page,
	}) => {
		await gotoStory(page, 'sheet-next--right-to-left');
		for (const side of ['left', 'right'] as const) {
			const sheet = page.locator(`#rtl-sheet-${side}`);
			await recordFrames(page, `rtl-sheet-${side}`);
			await page.locator(`#rtl-open-${side}`).click();
			await expect(sheet).toBeVisible();
			await atRest(sheet);
			await expect(sheet).toHaveCSS('direction', 'rtl');
			const rect = await box(sheet);
			expect(side === 'left' ? rect.x : rect.x + rect.width).toBeCloseTo(side === 'left' ? 0 : viewport(page).width, 0);
			const entering = await frames(page);
			expect(Math.max(...entering.map((frame) => offset(frame, side)))).toBeGreaterThan(0);
			expect(Math.min(...entering.map((frame) => offset(frame, side)))).toBe(0);

			const close = await box(sheet.locator('button.spartan-sheet-close'));
			const border = await sheet.evaluate((element) => element.clientLeft);
			expect(close.x - rect.x - border).toBeCloseTo(CLOSE_INSET, 0);
			await page.keyboard.press('Escape');
			await expect(sheet).toHaveCount(0);
		}
	});
});
