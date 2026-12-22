import { checkA11y, expect, gotoStory, test } from '../support';
import {
	measureAdding,
	measureClosing,
	measureOpening,
	measureRemoval,
	watchStaysOpen,
	watchStaysOpenOnceOver,
} from '../support/pointer-timing';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
		region: { enabled: false },
	},
};

test.describe('hover-card-next', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'hover-card-next--default');
	});

	test('opens when the pointer rests on the link, stays open over the card, and closes after leaving [pc-4, pc-5, ngpc-6, ngpc-7]', async ({
		page,
	}) => {
		const card = page.locator('#profile-card');
		await page.locator('#profile-link').hover();
		await expect(card).toBeVisible();
		await checkA11y(page, undefined, a11yRules);

		const closed = await watchStaysOpen(page, '#profile-link', '#profile-card', 500);
		await page.locator('#card-link').hover();
		expect(await closed(), 'the card stays open').toBe(Infinity);
		await expect(card).toBeVisible();

		await page.mouse.move(5, 5);
		await expect(card).toHaveCount(0);
	});

	test('opens on keyboard focus without taking focus, and closes on Escape [pc-6, ngpc-11, ngpc-18]', async ({
		page,
	}) => {
		const link = page.locator('#profile-link');
		await page.keyboard.press('Tab');
		await expect(link).toBeFocused();
		await expect(page.locator('#profile-card')).toBeVisible();
		await expect(link).toBeFocused();

		await page.keyboard.press('Escape');
		await expect(page.locator('#profile-card')).toHaveCount(0);
		await expect(link).toBeFocused();
	});

	test('the trigger stays a plain link', async ({ page }) => {
		const link = page.locator('#profile-link');
		await expect(link).not.toHaveAttribute('role');
		await expect(link).not.toHaveAttribute('aria-expanded');
		await expect(link).toHaveAttribute('href', '#spartan');
	});
});

test.describe('hover-card-next placement', () => {
	// The card is placed on whole pixels and the link is not, so allow one pixel.
	const near = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1);
	const boxes = async (page: import('@playwright/test').Page, name: string) => {
		const card = page.locator(`#${name}-card`);
		await page.locator(`#${name}-link`).hover();
		await expect(card).toBeVisible();
		await expect(card).not.toHaveAttribute('data-starting-style');
		const link = await page.locator(`#${name}-link`).boundingBox();
		const box = await card.boundingBox();
		if (!link || !box) throw new Error(`No box for ${name}`);
		return { link, card: box };
	};

	test('keeps the gap it was given [pc-114, pc-119]', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--gap');
		const { link, card } = await boxes(page, 'gap');
		near(card.y - (link.y + link.height), 16);
	});

	test('opens on each side of its link', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--sides');
		const top = await boxes(page, 'top');
		near(top.link.y - (top.card.y + top.card.height), 8);
		const right = await boxes(page, 'right');
		near(right.card.x - (right.link.x + right.link.width), 8);
		const bottom = await boxes(page, 'bottom');
		near(bottom.card.y - (bottom.link.y + bottom.link.height), 8);
		const left = await boxes(page, 'left');
		near(left.link.x - (left.card.x + left.card.width), 8);
	});

	test('lines up with the start, the center or the end of its link', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--alignment');
		const start = await boxes(page, 'start');
		near(start.card.x, start.link.x);
		const center = await boxes(page, 'center');
		near(center.card.x + center.card.width / 2, center.link.x + center.link.width / 2);
		const end = await boxes(page, 'end');
		near(end.card.x + end.card.width, end.link.x + end.link.width);
	});

	// The `delay` of the slow card in the story hover-card-next--delays.
	const SLOW_DELAY = 1000;
	// BRN_HOVER_CARD_DEFAULTS: what a card waits when its `closeDelay` of 0 is ignored.
	const DEFAULT_CLOSE_DELAY = 300;

	test('opens at once with no delay and waits when the delay is long [pc-14, ngpc-39]', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--delays');
		const slow = page.locator('#slow-card');
		await expect(slow).toHaveCount(0);
		const slowAdded = await measureAdding(page, '#slow-link', '#slow-card');
		await page.locator('#slow-link').hover();
		expect(await slowAdded()).toBeGreaterThanOrEqual(SLOW_DELAY);
		await expect(slow).toBeVisible();

		const instant = page.locator('#instant-card');
		await expect(instant).toHaveCount(0);
		const instantOpened = await measureOpening(page, '#instant-link', '#instant-card');
		await page.locator('#instant-link').hover();
		expect(await instantOpened()).toBeLessThan(300);
		await expect(instant).toBeVisible();

		const instantClosed = await measureClosing(page, '#instant-link', '#instant-card');
		const instantRemoved = await measureRemoval(page, '#instant-link', '#instant-card');
		await page.mouse.move(5, 5);
		expect(await instantClosed()).toBeLessThan(DEFAULT_CLOSE_DELAY);
		expect(await instantRemoved(), 'the exit animation included').toBeLessThan(500);
		await expect(instant).toHaveCount(0);
	});
});

test.describe('hover-card-next with a real pointer', () => {
	// A card that is still animating in has not reached its place yet, so measure once the target and the
	// cards around it have left their starting style and finished their own animations.
	const centre = async (page: import('@playwright/test').Page, selector: string) => {
		await page.locator(selector).evaluate(async (element) => {
			const chain: Element[] = [];
			for (let node: Element | null = element; node !== null; node = node.parentElement) chain.push(node);
			while (chain.some((node) => node.hasAttribute('data-starting-style'))) {
				await new Promise((resolve) => requestAnimationFrame(resolve));
			}
			await Promise.all(
				chain.flatMap((node) => node.getAnimations()).map((animation) => animation.finished.catch(() => undefined)),
			);
		});
		const box = await page.locator(selector).boundingBox();
		if (box === null) throw new Error(`no box for ${selector}`);
		return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
	};
	const moveTo = async (page: import('@playwright/test').Page, selector: string) => {
		const { x, y } = await centre(page, selector);
		await page.mouse.move(x, y, { steps: 8 });
	};

	test('a card inside a card keeps the outer card open, and both close when the pointer leaves [pc-21, pc-23, pc-25]', async ({
		page,
	}) => {
		await gotoStory(page, 'hover-card-next--nested');
		await page.mouse.move(5, 5);
		await moveTo(page, '#outer-link');
		await expect(page.locator('#outer-card')).toBeVisible();
		await moveTo(page, '#inner-link');
		await expect(page.locator('#inner-card')).toBeVisible();
		const outerClosed = await watchStaysOpenOnceOver(page, '#inner-card', '#outer-card', 600);
		const innerClosed = await watchStaysOpenOnceOver(page, '#inner-card', '#inner-card', 600);
		await moveTo(page, '#inner-card');
		expect(await outerClosed(), 'the outer card stays open').toBe(Infinity);
		expect(await innerClosed(), 'the inner card stays open').toBe(Infinity);
		await expect(page.locator('#outer-card')).toBeVisible();
		await expect(page.locator('#inner-card')).toBeVisible();

		await page.mouse.move(5, 5, { steps: 8 });
		await expect(page.locator('#inner-card')).toHaveCount(0);
		await expect(page.locator('#outer-card')).toHaveCount(0);
	});

	test('the outer card survives the inner one when the pointer returns to it [pc-22]', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--nested');
		await page.mouse.move(5, 5);
		await moveTo(page, '#outer-link');
		await expect(page.locator('#outer-card')).toBeVisible();
		await moveTo(page, '#inner-link');
		await expect(page.locator('#inner-card')).toBeVisible();
		await moveTo(page, '#inner-card');
		const outer = await centre(page, '#outer-card');
		await page.mouse.move(outer.box.x + 20, outer.box.y + 10, { steps: 8 });
		await expect(page.locator('#inner-card')).toHaveCount(0);
		await expect(page.locator('#outer-card')).toBeVisible();
	});

	test('a shared card moves to the second link at once, whatever its delay [pc-32, pc-34]', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--shared-card');
		await page.mouse.move(5, 5);
		await moveTo(page, '#ada-link');
		await expect(page.locator('#shared-card')).toHaveText('Ada');
		await moveTo(page, '#bo-link');
		await expect(page.locator('#shared-card')).toHaveText('Bo', { timeout: 1000 });
		await expect(page.locator('#bo-link')).toHaveAttribute('data-popup-open', '');

		await page.mouse.move(5, 5);
		await expect(page.locator('#shared-card')).toHaveCount(0);
		await page.keyboard.press('Tab');
		await expect(page.locator('#ada-link')).toBeFocused();
		await expect(page.locator('#shared-card')).toHaveText('Ada');
		await page.keyboard.press('Tab');
		await expect(page.locator('#bo-link')).toBeFocused();
		await expect(page.locator('#shared-card')).toHaveText('Bo', { timeout: 1000 });
	});

	test('closes when the pointer goes to an empty corner of the box around link and card', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--delays');
		await page.mouse.move(5, 5);
		await moveTo(page, '#instant-link');
		const card = page.locator('#instant-card');
		await expect(card).toBeVisible();
		const link = await centre(page, '#instant-link');
		const cardBox = (await centre(page, '#instant-card')).box;
		expect(cardBox.x).toBeLessThan(link.box.x - 30);
		await page.mouse.move(cardBox.x + 3, link.y, { steps: 8 });
		await expect(card).toHaveCount(0);
	});

	test('a disabled link shows no card and carries data-disabled [ngpc-20, ngpc-21]', async ({ page }) => {
		await gotoStory(page, 'hover-card-next--disabled');
		await expect(page.locator('#disabled-link')).toHaveAttribute('data-disabled', '');
		await moveTo(page, '#disabled-link');
		await page.waitForTimeout(300);
		await expect(page.locator('#disabled-card')).toHaveCount(0);
	});
});
