import type { Page } from '@playwright/test';
import { expect, gotoStory, test } from '../support';

type Lib = 'brn' | 'ui' | 'ngp' | 'base';
type Cap = 'title' | 'controlled' | 'trapFocus' | 'hover' | 'arrow' | 'twoTriggers';

const libs: readonly Lib[] = ['brn', 'ui', 'ngp', 'base'];
const BASE_UI_PATH = '/compare-base/index.html';

const caps: Record<Lib, readonly Cap[]> = {
	brn: ['title', 'controlled', 'trapFocus', 'twoTriggers'],
	ui: ['title', 'controlled', 'trapFocus', 'hover', 'arrow', 'twoTriggers'],
	ngp: ['arrow'],
	base: ['title', 'controlled', 'trapFocus', 'hover', 'arrow', 'twoTriggers'],
};

const t = (name: string) => `[data-t=${name}]`;

async function box(page: Page, name: string) {
	const rect = await page.locator(t(name)).boundingBox();
	if (!rect) throw new Error(`${name} has no box`);
	return rect;
}

async function settled(page: Page, name: string) {
	await expect
		.poll(() =>
			page
				.locator(t(name))
				.evaluate(
					(element) =>
						element.getAnimations().length +
						Number(element.hasAttribute('data-starting-style') || element.hasAttribute('data-enter')),
				),
		)
		.toBe(0);
}

const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('data-t') ?? '');
const focusInside = (page: Page, name: string) =>
	page.evaluate((s) => document.querySelector(s)?.contains(document.activeElement) ?? false, t(name));
const attrOnOrAbove = (page: Page, name: string, attrs: string[]) =>
	page.locator(t(name)).evaluate((element, list) => {
		for (const attr of list) {
			const holder = element.closest(`[${attr}]`);
			if (holder) return holder.getAttribute(attr);
		}
		return null;
	}, attrs);

for (const lib of libs) {
	test.describe(lib, () => {
		const has = (cap: Cap) => caps[lib].includes(cap);
		const needs = (cap: Cap) => test.skip(!has(cap), `${lib} has no ${cap}`);
		const go = async (page: Page, args?: string) => {
			if (lib === 'base') {
				await page.goto(`${BASE_UI_PATH}${args ? `?args=${args}` : ''}`);
				await page.locator('[data-test-ready]').waitFor();
				return;
			}
			await gotoStory(page, `compare--${lib}`, { args });
		};
		const open = async (page: Page, args?: string) => {
			await go(page, args);
			await page.locator(t('trigger')).click();
			await expect(page.locator(t('popup'))).toBeVisible();
			await settled(page, 'popup');
		};

		test.describe('trigger', () => {
			test('T01 click opens, a second click closes', async ({ page }) => {
				await open(page);
				await page.locator(t('trigger')).click();
				await expect(page.locator(t('popup'))).toBeHidden();
			});

			test('T02 aria-expanded follows the state, aria-haspopup is dialog', async ({ page }) => {
				await go(page);
				const trigger = page.locator(t('trigger'));
				await expect(trigger).toHaveAttribute('aria-expanded', 'false');
				await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
				await trigger.click();
				await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			});

			test('T03 aria-controls points at the open popup', async ({ page }) => {
				await open(page);
				const controls = await page.locator(t('trigger')).getAttribute('aria-controls');
				const id = await page.locator(t('popup')).getAttribute('id');
				expect(controls).toBeTruthy();
				expect(controls).toBe(id);
			});

			test('T04 Enter opens from the keyboard', async ({ page }) => {
				await go(page);
				await page.locator(t('trigger')).focus();
				await page.keyboard.press('Enter');
				await expect(page.locator(t('popup'))).toBeVisible();
			});

			test('T05 Space opens from the keyboard', async ({ page }) => {
				await go(page);
				await page.locator(t('trigger')).focus();
				await page.keyboard.press(' ');
				await expect(page.locator(t('popup'))).toBeVisible();
			});

			test('T06 a div trigger gets a button role, a tab stop, Enter and Space', async ({ page }) => {
				await go(page);
				const card = page.locator(t('div-trigger'));
				await expect(card).toHaveAttribute('role', 'button');
				await expect(card).toHaveAttribute('tabindex', '0');
				await card.focus();
				await page.keyboard.press('Enter');
				await expect(page.locator(t('div-popup'))).toBeVisible();
				await page.keyboard.press('Escape');
				await expect(page.locator(t('div-popup'))).toBeHidden();
				await card.focus();
				await page.keyboard.press(' ');
				await expect(page.locator(t('div-popup'))).toBeVisible();
			});

			test('N01 a disabled trigger does not open and stays collapsed', async ({ page }) => {
				await go(page, 'disabled:true');
				await page.locator(t('trigger')).click({ force: true });
				await page.waitForTimeout(200);
				await expect(page.locator(t('popup'))).toBeHidden();
				await expect(page.locator(t('trigger'))).not.toHaveAttribute('aria-expanded', 'true');
			});

			test('N20 a second trigger takes over the open popup and anchors it', async ({ page }) => {
				needs('twoTriggers');
				await open(page, 'twoTriggers:true');
				await page.locator(t('trigger2')).click();
				await expect(page.locator(t('popup'))).toBeVisible();
				await settled(page, 'popup');
				const trigger = await box(page, 'trigger2');
				const popup = await box(page, 'popup');
				expect(popup.x + popup.width / 2).toBeCloseTo(trigger.x + trigger.width / 2, 0);
			});
		});

		test.describe('popup', () => {
			test('T07 nothing is rendered until it opens', async ({ page }) => {
				await go(page);
				await expect(page.locator(t('popup'))).toHaveCount(0);
			});

			test('T08 is a dialog named by its title and described by its description', async ({ page }) => {
				needs('title');
				await open(page);
				const dialog = page.getByRole('dialog', { name: 'Dimensions' });
				await expect(dialog).toBeVisible();
				await expect(dialog).toHaveAccessibleDescription('Set the dimensions.');
			});

			test('N18 the dialog has an accessible name even without a title', async ({ page }) => {
				await open(page, 'notitle:true');
				const name = await page.locator(t('popup')).evaluate((element) => {
					const labelledby = element.getAttribute('aria-labelledby');
					const byId = labelledby
						?.split(' ')
						.map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
						.join(' ')
						.trim();
					return byId || element.getAttribute('aria-label') || '';
				});
				await expect(page.locator(t('popup'))).toHaveAttribute('role', 'dialog');
				expect(name).not.toBe('');
			});

			test('T09 focus moves into the popup when it opens', async ({ page }) => {
				await open(page);
				expect(await focusInside(page, 'popup')).toBe(true);
			});

			test('N04 an autofocus field gets focus when it opens', async ({ page }) => {
				await open(page, 'autofocus:true');
				await expect.poll(() => focused(page)).toBe('auto');
			});

			test('T10 Escape closes and focus returns to the trigger', async ({ page }) => {
				await open(page);
				await page.keyboard.press('Escape');
				await expect(page.locator(t('popup'))).toBeHidden();
				await expect.poll(() => focused(page)).toBe('trigger');
			});

			test('T11 a click outside closes it, and the click still reaches what was clicked', async ({ page }) => {
				await open(page);
				await page.locator(t('outside')).click();
				await expect(page.locator(t('popup'))).toBeHidden();
				await expect(page.locator(t('counts'))).toContainText('outside=1');
			});

			test('N07 a click outside on a button leaves focus on that button', async ({ page }) => {
				await open(page);
				await page.locator(t('outside')).click();
				await expect(page.locator(t('popup'))).toBeHidden();
				await expect.poll(() => focused(page)).toBe('outside');
			});

			test('N08 a click outside on empty space returns focus to the trigger', async ({ page }) => {
				await open(page);
				await page.mouse.click(5, 5);
				await expect(page.locator(t('popup'))).toBeHidden();
				await expect.poll(() => focused(page)).toBe('trigger');
			});

			test('T12 a click inside keeps it open', async ({ page }) => {
				await open(page);
				await page.locator(t('desc')).click();
				await expect(page.locator(t('popup'))).toBeVisible();
			});

			test('T13 Close closes and focus returns to the trigger', async ({ page }) => {
				await open(page);
				await page.locator(t('close')).click();
				await expect(page.locator(t('popup'))).toBeHidden();
				await expect.poll(() => focused(page)).toBe('trigger');
			});

			test('T14 tabbing out of the last element closes a non-modal popup', async ({ page }) => {
				await open(page);
				await page.locator(t('last')).focus();
				await page.keyboard.press('Tab');
				await expect(page.locator(t('popup'))).toBeHidden();
			});

			test('T15 Shift+Tab from the first field goes back to the trigger', async ({ page }) => {
				await open(page);
				await page.locator(t('first')).focus();
				await page.keyboard.press('Shift+Tab');
				await expect.poll(() => focused(page)).toBe('trigger');
			});

			test('T16 keepMounted keeps the closed popup in the page, hidden', async ({ page }) => {
				await open(page, 'keepMounted:true');
				await page.keyboard.press('Escape');
				await expect(page.locator(t('popup'))).toHaveCount(1);
				await expect(page.locator(t('popup'))).toBeHidden();
			});

			test('N05 keepMounted keeps what was typed across close and reopen', async ({ page }) => {
				await open(page, 'keepMounted:true');
				await page.locator(t('first')).fill('kept');
				await page.keyboard.press('Escape');
				await expect(page.locator(t('popup'))).toBeHidden();
				await page.locator(t('trigger')).click();
				await expect(page.locator(t('first'))).toHaveValue('kept');
			});

			test('T17 a controlled popup asks to open but stays closed', async ({ page }) => {
				needs('controlled');
				await go(page, 'controlled:true');
				await page.locator(t('trigger')).click();
				await expect(page.locator(t('counts'))).toContainText('changes=1');
				await expect(page.locator(t('popup'))).toBeHidden();
			});

			test('N06 opening another popover closes this one', async ({ page }) => {
				await open(page);
				await page.locator(t('div-trigger')).click();
				await expect(page.locator(t('div-popup'))).toBeVisible();
				await expect(page.locator(t('popup'))).toBeHidden();
			});

			test('N19 dismissal keeps working across reopens', async ({ page }) => {
				await open(page);
				await page.locator(t('outside')).click();
				await expect(page.locator(t('popup'))).toBeHidden();
				await page.locator(t('trigger')).click();
				await expect(page.locator(t('popup'))).toBeVisible();
				await page.keyboard.press('Escape');
				await expect(page.locator(t('popup'))).toBeHidden();
			});
		});

		test.describe('modal', () => {
			test('N14 only a modal popup says aria-modal', async ({ page }) => {
				await open(page);
				await expect(page.locator(t('popup'))).not.toHaveAttribute('aria-modal', 'true');
				await open(page, 'modal:true');
				await expect(page.locator(t('popup'))).toHaveAttribute('aria-modal', 'true');
			});

			test('T18 modal keeps Tab inside the popup', async ({ page }) => {
				await open(page, 'modal:true');
				await page.locator(t('last')).focus();
				await page.keyboard.press('Tab');
				expect(await focusInside(page, 'popup')).toBe(true);
			});

			test('T19 modal stops an outside click from reaching the page', async ({ page }) => {
				await open(page, 'modal:true');
				const target = await box(page, 'outside');
				await page.mouse.click(target.x + target.width / 2, target.y + target.height / 2);
				await expect(page.locator(t('popup'))).toBeHidden();
				await expect(page.locator(t('counts'))).toContainText('outside=0');
			});

			test('N15 modal hides the rest of the page from keyboard and screen readers', async ({ page }) => {
				await open(page, 'modal:true');
				const hidden = await page
					.locator(t('outside'))
					.evaluate((element) => element.closest('[inert], [aria-hidden="true"]') !== null);
				expect(hidden).toBe(true);
			});

			test('T20 modal stops the page from scrolling', async ({ page }) => {
				await open(page, 'modal:true;tall:true');
				const before = await page.evaluate(() => window.scrollY);
				await page.mouse.move(10, 10);
				await page.mouse.wheel(0, 600);
				await page.waitForTimeout(200);
				expect(await page.evaluate(() => window.scrollY)).toBe(before);
			});

			test('N16 opening a modal popup does not move the page', async ({ page }) => {
				await go(page, 'modal:true;tall:true');
				const before = await box(page, 'trigger');
				await page.locator(t('trigger')).click();
				await expect(page.locator(t('popup'))).toBeVisible();
				await settled(page, 'popup');
				const after = await box(page, 'trigger');
				expect([after.x, after.y]).toEqual([before.x, before.y]);
			});

			test('N21 opening a popover on a long page does not scroll it', async ({ page }) => {
				await go(page, 'tall:true');
				await page.locator(t('trigger')).click();
				await expect(page.locator(t('popup'))).toBeVisible();
				await settled(page, 'popup');
				expect(await page.evaluate(() => window.scrollY)).toBe(0);
			});

			test('T21 trap-focus keeps Tab inside but lets the page scroll', async ({ page }) => {
				needs('trapFocus');
				await open(page, 'modal:trap-focus;tall:true');
				await page.locator(t('last')).focus();
				await page.keyboard.press('Tab');
				expect(await focusInside(page, 'popup')).toBe(true);
				await page.mouse.move(10, 10);
				await page.mouse.wheel(0, 600);
				await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
			});
		});

		test.describe('placement', () => {
			test('T22 sits centred below the trigger, 4px away', async ({ page }) => {
				await open(page);
				const trigger = await box(page, 'trigger');
				const popup = await box(page, 'popup');
				expect(popup.y - (trigger.y + trigger.height)).toBeCloseTo(4, 0);
				expect(popup.x + popup.width / 2).toBeCloseTo(trigger.x + trigger.width / 2, 0);
			});

			for (const side of ['top', 'left', 'right'] as const) {
				test(`T23 side ${side} puts it on that side and says so`, async ({ page }) => {
					await open(page, `side:${side}`);
					const trigger = await box(page, 'trigger');
					const popup = await box(page, 'popup');
					if (side === 'top') expect(popup.y + popup.height).toBeLessThanOrEqual(trigger.y);
					if (side === 'left') expect(popup.x + popup.width).toBeLessThanOrEqual(trigger.x);
					if (side === 'right') expect(popup.x).toBeGreaterThanOrEqual(trigger.x + trigger.width);
					expect(await attrOnOrAbove(page, 'popup', ['data-side', 'data-placement'])).toMatch(new RegExp(`^${side}`));
				});
			}

			test('T24 align start and end line up the edges', async ({ page }) => {
				await open(page, 'align:start');
				const trigger = await box(page, 'trigger');
				expect((await box(page, 'popup')).x).toBeCloseTo(trigger.x, 0);
				await open(page, 'align:end');
				const popup = await box(page, 'popup');
				expect(popup.x + popup.width).toBeCloseTo(trigger.x + trigger.width, 0);
			});

			test('T25 align start follows right-to-left text', async ({ page }) => {
				await open(page, 'align:start;dir:rtl');
				const trigger = await box(page, 'trigger');
				const popup = await box(page, 'popup');
				expect(popup.x + popup.width).toBeCloseTo(trigger.x + trigger.width, 0);
			});

			test('T26 flips above when there is no room below', async ({ page }) => {
				await open(page, 'place:bottom');
				const trigger = await box(page, 'trigger');
				expect((await box(page, 'popup')).y + 1).toBeLessThan(trigger.y);
			});

			test('T27 shifts to stay on screen near the right edge', async ({ page }) => {
				await open(page, 'place:right');
				const popup = await box(page, 'popup');
				expect(popup.x + popup.width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
			});

			test('T28 follows the trigger when the page scrolls', async ({ page }) => {
				await open(page, 'tall:true');
				await page.evaluate(() => window.scrollTo(0, 100));
				await expect
					.poll(async () => {
						const trigger = await box(page, 'trigger');
						const popup = await box(page, 'popup');
						return Math.round(popup.y - (trigger.y + trigger.height));
					})
					.toBe(4);
			});

			test('T29 sets a transform origin for animations', async ({ page }) => {
				await open(page);
				const origin = await page.locator(t('popup')).evaluate((element) => {
					const style = getComputedStyle(element);
					return ['--transform-origin', '--ngp-popover-transform-origin']
						.map((name) => style.getPropertyValue(name).trim())
						.find(Boolean);
				});
				expect(origin ?? '').not.toBe('');
			});

			test('T30 marks the popup when its trigger scrolls out of view', async ({ page }) => {
				await open(page, 'tall:true');
				await page.evaluate(() => window.scrollTo(0, 1200));
				await expect
					.poll(async () =>
						(await page.locator(t('popup')).count()) === 0
							? 'closed'
							: await attrOnOrAbove(page, 'popup', ['data-anchor-hidden', 'data-reference-hidden']),
					)
					.not.toBeNull();
			});

			test('N11 the arrow points at the trigger and says which side it is on', async ({ page }) => {
				needs('arrow');
				await open(page, 'arrow:true');
				const trigger = await box(page, 'trigger');
				const arrow = await box(page, 'arrow');
				expect(Math.abs(arrow.x + arrow.width / 2 - (trigger.x + trigger.width / 2))).toBeLessThanOrEqual(1.5);
				expect(await attrOnOrAbove(page, 'arrow', ['data-side', 'data-placement'])).toMatch(/^bottom/);
			});
		});

		test.describe('hover', () => {
			test('N12 resting the pointer opens it, and leaving closes it', async ({ page }) => {
				needs('hover');
				await go(page, 'hover:true');
				await page.locator(t('trigger')).hover();
				await expect(page.locator(t('popup'))).toBeVisible();
				await page.mouse.move(5, 5);
				await expect(page.locator(t('popup'))).toBeHidden();
			});

			test('N13 a press on a hover-opened trigger keeps it open after leaving', async ({ page }) => {
				needs('hover');
				await go(page, 'hover:true');
				await page.locator(t('trigger')).hover();
				await expect(page.locator(t('popup'))).toBeVisible();
				await page.locator(t('trigger')).click();
				await page.mouse.move(5, 5);
				await page.waitForTimeout(400);
				await expect(page.locator(t('popup'))).toBeVisible();
			});
		});

		test.describe('nesting and animation', () => {
			test('T31 Escape in a nested popup closes only the nested one', async ({ page }) => {
				await open(page);
				await page.locator(t('inner-trigger')).click();
				await expect(page.locator(t('inner-popup'))).toBeVisible();
				await page.keyboard.press('Escape');
				await expect(page.locator(t('inner-popup'))).toBeHidden();
				await expect(page.locator(t('popup'))).toBeVisible();
			});

			test('N10 Escape from a nested popup returns focus to its trigger', async ({ page }) => {
				await open(page);
				await page.locator(t('inner-trigger')).click();
				await expect(page.locator(t('inner-popup'))).toBeVisible();
				await page.locator(t('inner-btn')).focus();
				await page.keyboard.press('Escape');
				await expect(page.locator(t('inner-popup'))).toBeHidden();
				await expect.poll(() => focused(page)).toBe('inner-trigger');
			});

			test('T32 a click in the outer popup closes only the nested one', async ({ page }) => {
				await open(page);
				await page.locator(t('inner-trigger')).click();
				await expect(page.locator(t('inner-popup'))).toBeVisible();
				await page.locator(t('desc')).click();
				await expect(page.locator(t('inner-popup'))).toBeHidden();
				await expect(page.locator(t('popup'))).toBeVisible();
			});

			test('N09 a click outside both closes the whole stack and returns focus to the first trigger', async ({ page }) => {
				await open(page);
				await page.locator(t('inner-trigger')).click();
				await expect(page.locator(t('inner-popup'))).toBeVisible();
				await page.mouse.click(5, 5);
				await expect(page.locator(t('inner-popup'))).toBeHidden();
				await expect(page.locator(t('popup'))).toBeHidden();
				await expect.poll(() => focused(page)).toBe('trigger');
			});

			test('T33 waits for the exit transition before removing the popup', async ({ page }) => {
				await open(page);
				await page.evaluate(() => {
					const w = window as unknown as { pressed: number; removed: number };
					const popup = document.querySelector('[data-t=popup]');
					w.pressed = 0;
					w.removed = 0;
					document.addEventListener('keydown', () => (w.pressed = performance.now()), { capture: true, once: true });
					new MutationObserver((records) => {
						for (const record of records) {
							if (Array.from(record.removedNodes).some((node) => node === popup || node.contains(popup))) {
								w.removed = performance.now();
							}
						}
					}).observe(document.body, { subtree: true, childList: true });
				});
				await page.keyboard.press('Escape');
				await expect(page.locator(t('popup'))).toHaveCount(0);
				const kept = await page.evaluate(() => {
					const w = window as unknown as { pressed: number; removed: number };
					return w.removed - w.pressed;
				});
				expect(kept).toBeGreaterThanOrEqual(120);
			});

			test('N02 aria-expanded turns false as soon as closing starts', async ({ page }) => {
				await open(page);
				await page.keyboard.press('Escape');
				await expect(page.locator(t('trigger'))).toHaveAttribute('aria-expanded', 'false', { timeout: 100 });
			});

			test('N03 reopening during the exit transition keeps it open', async ({ page }) => {
				await open(page);
				await page.keyboard.press('Escape');
				await page.locator(t('trigger')).click();
				await page.waitForTimeout(400);
				await expect(page.locator(t('popup'))).toBeVisible();
				await expect(page.locator(t('trigger'))).toHaveAttribute('aria-expanded', 'true');
			});

			test('T34 starts the enter transition from a starting state', async ({ page }) => {
				await go(page);
				await page.evaluate(() => {
					const w = window as unknown as { seen: number };
					w.seen = 0;
					const starting = (node: Element) =>
						node.hasAttribute('data-starting-style') || node.hasAttribute('data-enter');
					new MutationObserver((records) => {
						for (const record of records) {
							const node = record.target;
							if (node instanceof Element && node.closest('[data-t=popup]') && starting(node)) w.seen++;
							for (const added of record.addedNodes) {
								if (!(added instanceof Element)) continue;
								const popup = added.matches('[data-t=popup]') ? added : added.querySelector('[data-t=popup]');
								if (popup && starting(popup)) w.seen++;
							}
						}
					}).observe(document.body, { subtree: true, childList: true, attributes: true });
				});
				await page.locator(t('trigger')).click();
				await expect(page.locator(t('popup'))).toBeVisible();
				await expect.poll(() => page.evaluate(() => (window as unknown as { seen: number }).seen)).toBeGreaterThan(0);
			});
		});

		test.describe('touch', () => {
			test.use({ hasTouch: true });

			test('N17 a tap opens it and focuses the popup itself, so no on-screen keyboard appears', async ({ page }) => {
				await go(page);
				await page.locator(t('trigger')).tap();
				await expect(page.locator(t('popup'))).toBeVisible();
				await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).not.toBe('INPUT');
				expect(await focusInside(page, 'popup')).toBe(true);
			});
		});
	});
}
