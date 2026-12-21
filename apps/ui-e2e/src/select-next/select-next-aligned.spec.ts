import type { Locator, Page } from '@playwright/test';
import { expect, gotoStory, test } from '../support';

const CLOCK_START = new Date('2026-01-01T00:00:00Z');
const CLOCK_PAUSED = new Date('2026-01-01T01:00:00Z');

async function centreY(locator: Locator): Promise<number> {
	const box = await locator.boundingBox();
	if (!box) throw new Error('No box to take the centre of');
	return box.y + box.height / 2;
}

async function animationsEnded(page: Page): Promise<void> {
	await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
}

test.describe('select-next aligned with the trigger', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'select-next--default');
	});

	test('opens over the trigger with the first option on the value, and the list inside the popup is the listbox', async ({
		page,
	}) => {
		const trigger = page.locator('#fruit');
		const content = page.locator('#fruit-list');
		await trigger.click();

		await expect(content).toBeVisible();
		await expect(content).toHaveAttribute('data-side', 'none');
		await expect(content).toHaveAttribute('data-align-trigger', 'true');
		await expect(content).toHaveAttribute('role', 'presentation');
		const list = content.getByRole('listbox');
		await expect(list).toHaveCount(1);
		await expect(trigger).toHaveAttribute('aria-controls', (await list.getAttribute('id')) ?? 'no id');
		await expect(page.locator('#apple')).toHaveAttribute('data-highlighted', '');
		const value = trigger.locator('[data-slot="select-value"]');
		const text = page.locator('#apple > span').first();
		await expect.poll(async () => Math.abs((await centreY(text)) - (await centreY(value)))).toBeLessThanOrEqual(1);
		const [valueBox, textBox] = [await value.boundingBox(), await text.boundingBox()];
		expect(Math.abs((valueBox?.x ?? 0) - (textBox?.x ?? 0))).toBeLessThanOrEqual(1);
	});

	test('opens again with the chosen option on the value', async ({ page }) => {
		const trigger = page.locator('#fruit');
		await trigger.click();
		await page.locator('#blueberry').click();
		await expect(trigger).toHaveText('Blueberry');
		await expect(page.locator('#fruit-list')).toBeHidden();

		await trigger.click();

		await expect(page.locator('#fruit-list')).toHaveAttribute('data-side', 'none');
		await expect(page.locator('#blueberry')).toHaveAttribute('data-highlighted', '');
		const value = trigger.locator('[data-slot="select-value"]');
		const text = page.locator('#blueberry > span').first();
		await expect.poll(async () => Math.abs((await centreY(text)) - (await centreY(value)))).toBeLessThanOrEqual(1);
	});
});

test.describe('select-next scroll arrows around the list', () => {
	test.afterEach(async ({ page }) => {
		await page.mouse.move(0, 0);
		await page.clock.resume();
	});

	test('the list scrolls under the arrows, which stay at the edges of the popup', async ({ page }) => {
		await page.clock.install({ time: CLOCK_START });
		await gotoStory(page, 'select-next--scrollable');
		await page.locator('#zone').click();
		await page.clock.runFor(500);
		await expect(page.locator('#zone-list')).toBeVisible();
		await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
		await page.clock.pauseAt(CLOCK_PAUSED);
		const popup = page.locator('#zone-list');
		const list = popup.getByRole('listbox');
		const up = popup.locator('[data-slot="select-scroll-up-button"]');
		const down = popup.locator('[data-slot="select-scroll-down-button"]');
		await expect(down).toHaveAttribute('data-visible', '');
		await expect(up).toBeHidden();

		const box = await down.boundingBox();
		if (!box) throw new Error('No box for the scroll down button');
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 1);
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 2 });
		await page.clock.runFor(400);

		await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
		await expect(up).toHaveAttribute('data-visible', '');
		expect(await popup.evaluate((element) => element.scrollTop)).toBe(0);
		const [popupBox, upBox, downBox] = [await popup.boundingBox(), await up.boundingBox(), await down.boundingBox()];
		if (!popupBox || !upBox || !downBox) throw new Error('No box');
		expect(Math.abs(upBox.y - popupBox.y)).toBeLessThanOrEqual(1);
		expect(Math.abs(downBox.y + downBox.height - (popupBox.y + popupBox.height))).toBeLessThanOrEqual(1);
	});
});

test.describe('select-next below the trigger', () => {
	test('opens below the trigger and stays there once an option is chosen', async ({ page }) => {
		await gotoStory(page, 'select-next--anchored');
		const trigger = page.locator('#anchored-fruit');
		const content = page.locator('#anchored-fruit-list');
		const below = async (): Promise<void> => {
			await expect(content).toBeVisible();
			await animationsEnded(page);
			await expect(content).toHaveAttribute('data-side', 'bottom');
			await expect(content).toHaveAttribute('data-align-trigger', 'false');
			const [triggerBox, contentBox] = [await trigger.boundingBox(), await content.boundingBox()];
			if (!triggerBox || !contentBox) throw new Error('No box');
			expect(contentBox.y).toBeGreaterThanOrEqual(triggerBox.y + triggerBox.height);
			expect(Math.abs(contentBox.width - triggerBox.width)).toBeLessThanOrEqual(1);
		};

		await trigger.click();
		await below();
		await page.locator('#anchored-banana').click();
		await expect(trigger).toHaveText('Banana');
		await expect(content).toBeHidden();

		await trigger.click();
		await below();
		await expect(page.locator('#anchored-banana')).toHaveAttribute('data-highlighted', '');
	});
});
