import type { Page } from '@playwright/test';
import { expect, gotoStory, test } from '../support';

const libs = ['brn', 'ui'] as const;

async function box(page: Page, selector: string) {
	const rect = await page.locator(selector).boundingBox();
	if (!rect) throw new Error(`${selector} has no box`);
	return rect;
}

async function settled(page: Page, selector: string) {
	await expect.poll(() => page.locator(selector).evaluate((element) => element.getAnimations().length)).toBe(0);
}

async function focusedId(page: Page) {
	return page.evaluate(() => document.activeElement?.getAttribute('data-t') ?? '');
}

async function focusInside(page: Page, selector: string) {
	return page.evaluate((s) => document.querySelector(s)?.contains(document.activeElement) ?? false, selector);
}

for (const lib of libs) {
	test.describe(lib, () => {
		const go = (page: Page, args?: string) => gotoStory(page, `compare--${lib}`, { args });
		const open = async (page: Page, args?: string) => {
			await go(page, args);
			await page.locator('[data-t=trigger]').click();
			await expect(page.locator('[data-t=popup]')).toBeVisible();
			await settled(page, '[data-t=popup]');
		};

		test.describe('trigger', () => {
			test('T01 click opens, a second click closes', async ({ page }) => {
				await open(page);
				await page.locator('[data-t=trigger]').click();
				await expect(page.locator('[data-t=popup]')).toBeHidden();
			});

			test('T02 aria-expanded follows the state, aria-haspopup is dialog', async ({ page }) => {
				await go(page);
				const trigger = page.locator('[data-t=trigger]');
				await expect(trigger).toHaveAttribute('aria-expanded', 'false');
				await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
				await trigger.click();
				await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			});

			test('T03 aria-controls points at the open popup', async ({ page }) => {
				await open(page);
				const controls = await page.locator('[data-t=trigger]').getAttribute('aria-controls');
				const popupId = await page.locator('[data-t=popup]').getAttribute('id');
				expect(controls).toBeTruthy();
				expect(controls).toBe(popupId);
			});

			test('T04 Enter opens from the keyboard', async ({ page }) => {
				await go(page);
				await page.locator('[data-t=trigger]').focus();
				await page.keyboard.press('Enter');
				await expect(page.locator('[data-t=popup]')).toBeVisible();
			});

			test('T05 Space opens from the keyboard', async ({ page }) => {
				await go(page);
				await page.locator('[data-t=trigger]').focus();
				await page.keyboard.press(' ');
				await expect(page.locator('[data-t=popup]')).toBeVisible();
			});

			test('T06 a div trigger gets a button role, a tab stop, Enter and Space', async ({ page }) => {
				await go(page);
				const card = page.locator('[data-t=div-trigger]');
				await expect(card).toHaveAttribute('role', 'button');
				await expect(card).toHaveAttribute('tabindex', '0');
				await card.focus();
				await page.keyboard.press('Enter');
				await expect(page.locator('[data-t=div-popup]')).toBeVisible();
				await page.keyboard.press('Escape');
				await expect(page.locator('[data-t=div-popup]')).toBeHidden();
				await card.focus();
				await page.keyboard.press(' ');
				await expect(page.locator('[data-t=div-popup]')).toBeVisible();
			});
		});

		test.describe('popup', () => {
			test('T07 nothing is rendered until it opens', async ({ page }) => {
				await go(page);
				await expect(page.locator('[data-t=popup]')).toHaveCount(0);
			});

			test('T08 is a dialog named by its title and described by its description', async ({ page }) => {
				await open(page);
				const dialog = page.getByRole('dialog', { name: 'Dimensions' });
				await expect(dialog).toBeVisible();
				await expect(dialog).toHaveAccessibleDescription('Set the dimensions.');
			});

			test('T09 focus moves into the popup when it opens', async ({ page }) => {
				await open(page);
				expect(await focusInside(page, '[data-t=popup]')).toBe(true);
			});

			test('T10 Escape closes and focus returns to the trigger', async ({ page }) => {
				await open(page);
				await page.keyboard.press('Escape');
				await expect(page.locator('[data-t=popup]')).toBeHidden();
				expect(await focusedId(page)).toBe('trigger');
			});

			test('T11 a click outside closes it, and the click still reaches what was clicked', async ({ page }) => {
				await open(page);
				await page.locator('[data-t=outside]').click();
				await expect(page.locator('[data-t=popup]')).toBeHidden();
				await expect(page.locator('[data-t=counts]')).toContainText('outside=1');
			});

			test('T12 a click inside keeps it open', async ({ page }) => {
				await open(page);
				await page.locator('[data-t=desc]').click();
				await expect(page.locator('[data-t=popup]')).toBeVisible();
			});

			test('T13 Close closes and focus returns to the trigger', async ({ page }) => {
				await open(page);
				await page.locator('[data-t=close]').click();
				await expect(page.locator('[data-t=popup]')).toBeHidden();
				expect(await focusedId(page)).toBe('trigger');
			});

			test('T14 tabbing out of the last element closes a non-modal popup', async ({ page }) => {
				await open(page);
				await page.locator('[data-t=last]').focus();
				await page.keyboard.press('Tab');
				await expect(page.locator('[data-t=popup]')).toBeHidden();
			});

			test('T15 Shift+Tab from the first field goes back to the trigger', async ({ page }) => {
				await open(page);
				await page.locator('[data-t=first]').focus();
				await page.keyboard.press('Shift+Tab');
				expect(await focusedId(page)).toBe('trigger');
			});

			test('T16 keepMounted keeps the closed popup in the page, hidden', async ({ page }) => {
				await open(page, 'keepMounted:true');
				await page.keyboard.press('Escape');
				await expect(page.locator('[data-t=popup]')).toHaveCount(1);
				await expect(page.locator('[data-t=popup]')).toBeHidden();
			});

			test('T17 a controlled popup asks to open but stays closed', async ({ page }) => {
				await go(page, 'controlled:true');
				await page.locator('[data-t=trigger]').click();
				await expect(page.locator('[data-t=counts]')).toContainText('changes=1');
				await expect(page.locator('[data-t=popup]')).toBeHidden();
			});
		});

		test.describe('modal', () => {
			test('T18 modal keeps Tab inside the popup', async ({ page }) => {
				await open(page, 'modal:true');
				await page.locator('[data-t=last]').focus();
				await page.keyboard.press('Tab');
				expect(await focusInside(page, '[data-t=popup]')).toBe(true);
			});

			test('T19 modal stops an outside click from reaching the page', async ({ page }) => {
				await open(page, 'modal:true');
				const target = await box(page, '[data-t=outside]');
				await page.mouse.click(target.x + target.width / 2, target.y + target.height / 2);
				await expect(page.locator('[data-t=popup]')).toBeHidden();
				await expect(page.locator('[data-t=counts]')).toContainText('outside=0');
			});

			test('T20 modal stops the page from scrolling', async ({ page }) => {
				await open(page, 'modal:true;tall:true');
				await page.mouse.move(10, 10);
				await page.mouse.wheel(0, 600);
				await page.waitForTimeout(200);
				expect(await page.evaluate(() => window.scrollY)).toBe(0);
			});

			test('T21 trap-focus keeps Tab inside but lets the page scroll', async ({ page }) => {
				await open(page, 'modal:trap-focus;tall:true');
				await page.locator('[data-t=last]').focus();
				await page.keyboard.press('Tab');
				expect(await focusInside(page, '[data-t=popup]')).toBe(true);
				await page.mouse.move(10, 10);
				await page.mouse.wheel(0, 600);
				await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
			});
		});

		test.describe('placement', () => {
			test('T22 sits centred below the trigger, 4px away', async ({ page }) => {
				await open(page);
				const trigger = await box(page, '[data-t=trigger]');
				const popup = await box(page, '[data-t=popup]');
				expect(popup.y - (trigger.y + trigger.height)).toBeCloseTo(4, 0);
				expect(popup.x + popup.width / 2).toBeCloseTo(trigger.x + trigger.width / 2, 0);
			});

			for (const side of ['top', 'left', 'right'] as const) {
				test(`T23 side ${side} puts it on that side`, async ({ page }) => {
					await open(page, `side:${side}`);
					const trigger = await box(page, '[data-t=trigger]');
					const popup = await box(page, '[data-t=popup]');
					if (side === 'top') expect(popup.y + popup.height).toBeLessThanOrEqual(trigger.y);
					if (side === 'left') expect(popup.x + popup.width).toBeLessThanOrEqual(trigger.x);
					if (side === 'right') expect(popup.x).toBeGreaterThanOrEqual(trigger.x + trigger.width);
					await expect(page.locator('[data-t=popup]')).toHaveAttribute('data-side', side);
				});
			}

			test('T24 align start and end line up the edges', async ({ page }) => {
				await open(page, 'align:start');
				const trigger = await box(page, '[data-t=trigger]');
				expect((await box(page, '[data-t=popup]')).x).toBeCloseTo(trigger.x, 0);
				await open(page, 'align:end');
				const popup = await box(page, '[data-t=popup]');
				expect(popup.x + popup.width).toBeCloseTo(trigger.x + trigger.width, 0);
			});

			test('T25 align start follows right-to-left text', async ({ page }) => {
				await open(page, 'align:start;dir:rtl');
				const trigger = await box(page, '[data-t=trigger]');
				const popup = await box(page, '[data-t=popup]');
				expect(popup.x + popup.width).toBeCloseTo(trigger.x + trigger.width, 0);
			});

			test('T26 flips above when there is no room below', async ({ page }) => {
				await open(page, 'place:bottom');
				const trigger = await box(page, '[data-t=trigger]');
				expect((await box(page, '[data-t=popup]')).y + 1).toBeLessThan(trigger.y);
				await expect(page.locator('[data-t=popup]')).toHaveAttribute('data-side', 'top');
			});

			test('T27 shifts to stay on screen near the right edge', async ({ page }) => {
				await open(page, 'place:right');
				const popup = await box(page, '[data-t=popup]');
				expect(popup.x + popup.width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
			});

			test('T28 follows the trigger when the page scrolls', async ({ page }) => {
				await open(page, 'tall:true');
				await page.evaluate(() => window.scrollTo(0, 100));
				await expect
					.poll(async () => {
						const trigger = await box(page, '[data-t=trigger]');
						const popup = await box(page, '[data-t=popup]');
						return Math.round(popup.y - (trigger.y + trigger.height));
					})
					.toBe(4);
			});

			test('T29 sets a transform origin for animations', async ({ page }) => {
				await open(page);
				const origin = await page
					.locator('[data-t=popup]')
					.evaluate((element) => getComputedStyle(element).getPropertyValue('--transform-origin'));
				expect(origin.trim()).not.toBe('');
			});

			test('T30 marks the popup when its trigger scrolls out of view', async ({ page }) => {
				await open(page, 'tall:true');
				await page.evaluate(() => window.scrollTo(0, 1200));
				const popup = page.locator('[data-t=popup]');
				await expect
					.poll(async () => (await popup.count()) === 0 || (await popup.getAttribute('data-anchor-hidden')) !== null)
					.toBe(true);
			});
		});

		test.describe('nesting and animation', () => {
			test('T31 Escape in a nested popup closes only the nested one', async ({ page }) => {
				await open(page);
				await page.locator('[data-t=inner-trigger]').click();
				await expect(page.locator('[data-t=inner-popup]')).toBeVisible();
				await page.keyboard.press('Escape');
				await expect(page.locator('[data-t=inner-popup]')).toBeHidden();
				await expect(page.locator('[data-t=popup]')).toBeVisible();
			});

			test('T32 a click in the outer popup closes only the nested one', async ({ page }) => {
				await open(page);
				await page.locator('[data-t=inner-trigger]').click();
				await expect(page.locator('[data-t=inner-popup]')).toBeVisible();
				await page.locator('[data-t=desc]').click();
				await expect(page.locator('[data-t=inner-popup]')).toBeHidden();
				await expect(page.locator('[data-t=popup]')).toBeVisible();
			});

			test('T33 waits for the exit transition before removing the popup', async ({ page }) => {
				await open(page);
				await page.keyboard.press('Escape');
				const popup = page.locator('[data-t=popup]');
				await expect(popup).toHaveAttribute('data-ending-style', /.*/, { timeout: 100 });
				await expect(popup).toHaveCount(0);
			});

			test('T34 starts the enter transition from data-starting-style', async ({ page }) => {
				await go(page);
				await page.evaluate(() => {
					const seen: string[] = [];
					(window as unknown as { seen: string[] }).seen = seen;
					new MutationObserver((records) => {
						for (const record of records) {
							if (record.type === 'attributes' && record.attributeName === 'data-starting-style') seen.push('start');
							if (record.type === 'childList') {
								for (const node of record.addedNodes) {
									if (node instanceof HTMLElement && node.querySelector('[data-t=popup]')?.hasAttribute('data-starting-style')) seen.push('start');
									if (node instanceof HTMLElement && node.getAttribute('data-t') === 'popup' && node.hasAttribute('data-starting-style')) seen.push('start');
								}
							}
						}
					}).observe(document.body, { subtree: true, childList: true, attributes: true });
				});
				await page.locator('[data-t=trigger]').click();
				await expect(page.locator('[data-t=popup]')).toBeVisible();
				await expect.poll(() => page.evaluate(() => (window as unknown as { seen: string[] }).seen.length)).toBeGreaterThan(0);
				await expect(page.locator('[data-t=popup]')).not.toHaveAttribute('data-starting-style');
			});
		});
	});
}
