import type { Locator, Page } from '@playwright/test';
import { checkA11y, expect, gotoStory, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

const DIRECTIONS = ['down', 'up', 'left', 'right'] as const;
type Direction = (typeof DIRECTIONS)[number];

const SIDE_MAX_WIDTH = 384;
const PEEK = 240;
const TOP_GAP = 96;

function popupOf(page: Page, id: string): Locator {
	return page.locator(`#${id} [data-slot="drawer-popup"]`);
}

async function handleOf(popup: Locator): Promise<{ x: number; y: number }> {
	const rect = await box(popup);
	const handle = await box(popup.locator('[data-slot="drawer-swipe-handle"]'));
	return { x: handle.x - rect.x + handle.width / 2, y: handle.y - rect.y + handle.height / 2 };
}

async function box(locator: Locator) {
	const rect = await locator.boundingBox();
	if (rect === null) throw new Error('nothing to measure');
	return rect;
}

async function atRest(drawer: Locator): Promise<void> {
	await expect
		.poll(() =>
			drawer.evaluate(
				(element) =>
					!element.hasAttribute('data-starting-style') &&
					!element.hasAttribute('data-swiping') &&
					element.getAnimations().length === 0,
			),
		)
		.toBe(true);
}

const STEPS_PER_HALF = 5;

async function drag(page: Page, drawer: Locator, grab: { x: number; y: number }, by: { x: number; y: number }) {
	const rect = await box(drawer);
	const from = { x: rect.x + grab.x, y: rect.y + grab.y };
	await page.mouse.move(from.x, from.y);
	await page.mouse.down();
	await page.mouse.move(from.x + by.x / 2, from.y + by.y / 2, { steps: STEPS_PER_HALF });
	await page.mouse.move(from.x + by.x, from.y + by.y, { steps: STEPS_PER_HALF });
}

const HOLD_MS = 150;

async function swipe(page: Page, drawer: Locator, grab: { x: number; y: number }, by: { x: number; y: number }) {
	await drag(page, drawer, grab, by);
	await page.waitForTimeout(HOLD_MS);
	await page.mouse.up();
}

async function flick(page: Page, drawer: Locator, grab: { x: number; y: number }, by: { x: number; y: number }) {
	const rect = await box(drawer);
	const from = { x: rect.x + grab.x, y: rect.y + grab.y };
	await page.mouse.move(from.x, from.y);
	await page.evaluate(
		([start, end]) => {
			const target = document.elementFromPoint(start.x, start.y);
			if (target === null) throw new Error('nothing under the pointer');
			const pressedAt = performance.now();
			const fire = (type: string, point: { x: number; y: number }, buttons: number, afterMs: number) => {
				const event = new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					composed: true,
					pointerId: 1,
					pointerType: 'mouse',
					button: type === 'pointermove' ? -1 : 0,
					buttons,
					clientX: point.x,
					clientY: point.y,
				});
				// Events sent in one task can share a timestamp, and a drag of no duration has no velocity.
				Object.defineProperty(event, 'timeStamp', { value: pressedAt + afterMs });
				target.dispatchEvent(event);
			};
			fire('pointerdown', start, 1, 0);
			fire('pointermove', start, 1, 16);
			fire('pointermove', end, 1, 32);
			fire('pointerup', end, 0, 40);
		},
		[from, { x: from.x + by.x, y: from.y + by.y }] as const,
	);
}

test.describe('drawer-next default', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'drawer-next--default');
	});

	test('anchors to the bottom edge by default, over a backdrop, with no accessibility violations [old-drw-3]', async ({
		page,
	}) => {
		await checkA11y(page, undefined, a11yRules);
		await page.locator('#open-drawer').click();
		const drawer = popupOf(page, 'goal-drawer');
		await atRest(drawer);

		const viewport = page.viewportSize();
		const rect = await box(drawer);
		expect(Math.round(rect.y + rect.height)).toBe(viewport?.height);
		expect(Math.round(rect.x)).toBe(0);
		expect(Math.round(rect.width)).toBe(viewport?.width);
		await expect(drawer).toHaveAttribute('data-swipe-direction', 'down');
		await expect(drawer).toHaveAttribute('role', 'dialog');
		await expect(page.locator('[data-slot="drawer-overlay"].spartan-drawer-overlay')).toBeVisible();
		await expect(drawer.locator('[data-slot="drawer-swipe-handle"]')).toBeVisible();
		await checkA11y(page, undefined, a11yRules);
	});

	test('follows the pointer while it is dragged and springs back after a short drag', async ({ page }) => {
		await page.locator('#open-drawer').click();
		const drawer = popupOf(page, 'goal-drawer');
		await atRest(drawer);
		const rest = await box(drawer);

		await drag(page, drawer, await handleOf(drawer), { x: 0, y: 40 });
		await expect(drawer).toHaveAttribute('data-swiping', '');
		const firstMove = 40 / 2 / STEPS_PER_HALF;
		expect(Math.round((await box(drawer)).y - rest.y)).toBe(40 - firstMove);

		await page.mouse.up();
		await atRest(drawer);
		expect(Math.round((await box(drawer)).y)).toBe(Math.round(rest.y));
		await expect(drawer).toHaveAttribute('data-open', '');
	});

	test('closes when it is dragged past its middle, and returns focus to the trigger', async ({ page }) => {
		await page.locator('#open-drawer').click();
		const drawer = popupOf(page, 'goal-drawer');
		await atRest(drawer);
		const rest = await box(drawer);

		await swipe(page, drawer, await handleOf(drawer), { x: 0, y: rest.height * 0.7 });
		await expect(drawer).toHaveCount(0);
		await expect(page.locator('[data-slot="drawer-overlay"]')).toHaveCount(0);
		await expect(page.locator('#open-drawer')).toBeFocused();
	});

	test('closes on a quick flick down that ends well short of its middle', async ({ page }) => {
		await page.locator('#open-drawer').click();
		const drawer = popupOf(page, 'goal-drawer');
		await atRest(drawer);

		await swipe(page, drawer, await handleOf(drawer), { x: 0, y: 60 });
		await atRest(drawer);
		await expect(drawer).toHaveAttribute('data-open', '');

		await flick(page, drawer, await handleOf(drawer), { x: 0, y: 60 });
		await expect(drawer).toHaveCount(0);
	});

	test('does not start a mouse swipe from the content, and closes on Escape and from the close button', async ({
		page,
	}) => {
		await page.locator('#open-drawer').click();
		const drawer = popupOf(page, 'goal-drawer');
		await atRest(drawer);
		const rest = await box(drawer);
		const text = await box(page.locator('#goal-text'));

		await drag(page, drawer, { x: text.x - rest.x + 20, y: text.y - rest.y + 10 }, { x: 0, y: 60 });
		await expect(drawer).not.toHaveAttribute('data-swiping', '');
		expect(Math.round((await box(drawer)).y)).toBe(Math.round(rest.y));
		await page.mouse.up();

		await page.keyboard.press('Escape');
		await expect(drawer).toHaveCount(0);

		await page.locator('#open-drawer').click();
		await atRest(drawer);
		await page.locator('#cancel').click();
		await expect(drawer).toHaveCount(0);
	});
});

test.describe('drawer-next directions', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'drawer-next--directions');
	});

	const anchors: Record<Direction, string> = {
		down: 'anchors to the bottom edge when swipeDirection="down"',
		up: 'anchors to the top edge when direction="top" [old-drw-6]',
		left: 'anchors to the left edge when direction="left" [old-drw-5]',
		right: 'anchors to the right edge when direction="right" [old-drw-4]',
	};

	for (const direction of DIRECTIONS) {
		test(anchors[direction], async ({ page }) => {
			await page.locator(`#open-${direction}`).click();
			const drawer = popupOf(page, `drawer-${direction}`);
			await atRest(drawer);
			const viewport = page.viewportSize();
			if (viewport === null) throw new Error('the page has no viewport');
			const rect = await box(drawer);
			await expect(drawer).toHaveAttribute('data-swipe-direction', direction);

			switch (direction) {
				case 'down': {
					expect(Math.round(rect.y + rect.height)).toBe(viewport.height);
					expect(Math.round(rect.width)).toBe(viewport.width);
					break;
				}
				case 'up': {
					expect(Math.round(rect.y)).toBe(0);
					expect(Math.round(rect.width)).toBe(viewport.width);
					break;
				}
				case 'left': {
					expect(Math.round(rect.x)).toBe(0);
					expect(Math.round(rect.height)).toBe(viewport.height);
					expect(Math.round(rect.width)).toBe(SIDE_MAX_WIDTH);
					break;
				}
				case 'right': {
					expect(Math.round(rect.x + rect.width)).toBe(viewport.width);
					expect(Math.round(rect.height)).toBe(viewport.height);
					expect(Math.round(rect.width)).toBe(SIDE_MAX_WIDTH);
					break;
				}
			}
		});

		test(`the ${direction} drawer closes when it is swiped ${direction}, and not when swiped the other way`, async ({
			page,
		}) => {
			await page.locator(`#open-${direction}`).click();
			const drawer = popupOf(page, `drawer-${direction}`);
			await atRest(drawer);
			const rect = await box(drawer);
			const along = direction === 'down' || direction === 'up' ? rect.height : rect.width;
			const sign = direction === 'down' || direction === 'right' ? 1 : -1;
			const vertical = direction === 'down' || direction === 'up';
			const grab = await handleOf(drawer);
			const by = (distance: number) => (vertical ? { x: 0, y: distance } : { x: distance, y: 0 });

			await swipe(page, drawer, grab, by(-sign * along * 0.4));
			await atRest(drawer);
			await expect(drawer).toHaveAttribute('data-open', '');

			await swipe(page, drawer, grab, by(sign * along * 0.7));
			await expect(drawer).toHaveCount(0);
		});
	}
});

test.describe('drawer-next snap points', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'drawer-next--snap-points');
	});

	test('rests at the first snap point, settles on the next one when dragged, and closes when dragged down from the lowest', async ({
		page,
	}) => {
		const viewport = page.viewportSize();
		if (viewport === null) throw new Error('the page has no viewport');
		await page.locator('#open-snapping').click();
		const drawer = popupOf(page, 'snapping-drawer');
		const active = page.locator('#active-snap-point');
		await atRest(drawer);

		await expect(active).toHaveText('240px');
		expect(Math.round(viewport.height - (await box(drawer)).y)).toBe(PEEK);
		const full = viewport.height - TOP_GAP;
		expect(Math.round((await box(drawer)).height)).toBe(full);

		await swipe(page, drawer, await handleOf(drawer), { x: 0, y: -200 });
		await atRest(drawer);
		await expect(active).toHaveText('1');
		await expect(drawer).toHaveAttribute('data-expanded', '');
		expect(Math.round(viewport.height - (await box(drawer)).y)).toBe(full);

		await swipe(page, drawer, await handleOf(drawer), { x: 0, y: 200 });
		await atRest(drawer);
		await expect(active).toHaveText('240px');
		expect(Math.round(viewport.height - (await box(drawer)).y)).toBe(PEEK);

		await swipe(page, drawer, await handleOf(drawer), { x: 0, y: 200 });
		await expect(drawer).toHaveCount(0);
		await expect(active).toHaveText('240px');
	});
});

test.describe('drawer-next virtual keyboard', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'drawer-next--virtual-keyboard');
	});

	test('publishes the software keyboard inset on the viewport while a field is focused', async ({ page }) => {
		await checkA11y(page, undefined, a11yRules);
		await page.locator('#open-keyboard-drawer').click();
		const drawer = popupOf(page, 'keyboard-drawer');
		const viewport = page.locator('#keyboard-drawer');
		const inset = () => viewport.evaluate((element) => element.style.getPropertyValue('--drawer-keyboard-inset'));
		await atRest(drawer);

		await page.locator('#postal-code').focus();
		await expect.poll(inset).toBe('0px');

		await page.evaluate(() => {
			const keyboardHeight = 300;
			Object.defineProperty(VisualViewport.prototype, 'height', {
				configurable: true,
				get: () => window.innerHeight - keyboardHeight,
			});
			window.visualViewport?.dispatchEvent(new Event('resize'));
		});
		await expect.poll(inset).toBe('300px');
		await checkA11y(page, undefined, a11yRules);

		const fieldOffset = () =>
			page.evaluate((keyboardHeight) => {
				const form = document.querySelector('#keyboard-form')?.getBoundingClientRect();
				const field = document.querySelector('#postal-code')?.getBoundingClientRect();
				if (!form || !field) return null;
				const bottom = Math.min(form.bottom, window.innerHeight - keyboardHeight);
				return Math.round((field.top + field.bottom - form.top - bottom) / 2);
			}, 300);
		await expect.poll(async () => Math.abs((await fieldOffset()) ?? Infinity)).toBeLessThanOrEqual(1);
		await expect(page.locator('#postal-code')).toBeInViewport({ ratio: 1 });

		await page.locator('#keyboard-close').focus();
		await expect.poll(inset).toBe('0px');
	});
});
