import type { Locator, Page } from '@playwright/test';
import { STORY_ROOT, byText, caretToEnd, checkA11y, expect, gotoStory, test } from '../support';

const items = (page: Page) => page.locator('hlm-accordion-item');
const trigger = (item: Locator) => item.locator('[brnAccordionTrigger]');
const content = (item: Locator) => item.locator('hlm-accordion-content');

function firstThree(page: Page): [Locator, Locator, Locator] {
	return [items(page).nth(0), items(page).nth(1), items(page).nth(2)];
}

async function verifyAccordionSetup(page: Page): Promise<void> {
	await expect(page.locator('hlm-accordion')).not.toHaveAttribute('data-state');
	await expect(page.locator('hlm-accordion-item[data-open]')).toHaveCount(0);
	await expect(items(page)).toHaveCount(3);
	for (const item of firstThree(page)) {
		await expect(item).toHaveAttribute('data-closed', '');
		await expect(item).not.toHaveAttribute('data-open');
	}
}

async function verifyStateOpen(item: Locator): Promise<void> {
	await expect(item).toHaveAttribute('data-open', '');
	await expect(item).not.toHaveAttribute('data-closed');
	await expect(trigger(item)).toHaveAttribute('data-panel-open', '');
	await expect(trigger(item)).toHaveAttribute('aria-expanded', 'true');
	await expect(content(item)).toHaveAttribute('data-open', '');
	await expect(content(item)).not.toHaveAttribute('data-closed');
	await expect(content(item)).toBeVisible();
}

async function verifyStateClosed(item: Locator): Promise<void> {
	await expect(item).toHaveAttribute('data-closed', '');
	await expect(item).not.toHaveAttribute('data-open');
	await expect(trigger(item)).not.toHaveAttribute('data-panel-open');
	await expect(trigger(item)).toHaveAttribute('aria-expanded', 'false');
	await expect(content(item)).toHaveAttribute('data-closed', '');
	await expect(content(item)).not.toHaveAttribute('data-open');
	await expect(content(item)).toBeHidden();
}

function heightOf(locator: Locator): Promise<number> {
	return locator.evaluate((element) => element.getBoundingClientRect().height);
}

test.describe('accordion-next', () => {
	test.describe('ARIA semantics', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'accordion-next--default');
		});

		test('buttons act as headers with proper ARIA attributes [old-acc-13]', async ({ page }) => {
			const button = page.locator('hlm-accordion-trigger').first().locator('[brnAccordionTrigger]');

			expect(await button.evaluate((element) => element.tagName)).toBe('BUTTON');

			await expect(button).toHaveAttribute('aria-expanded', 'false');
			await expect(button).not.toHaveAttribute('aria-controls');

			await button.click();
			await expect(button).toHaveAttribute('aria-expanded', 'true');

			const controlsId = await button.getAttribute('aria-controls');
			expect(controlsId).toMatch(/^brn-accordion-content-/);
			await expect(page.locator(`#${controlsId}`)).toHaveCount(1);
		});

		test('header button is wrapped in semantic heading [old-acc-14, ng-acc-8]', async ({ page }) => {
			const heading = await page
				.locator('[brnAccordionTrigger]')
				.first()
				.evaluate((button) => {
					const found = button.closest('h1,h2,h3,h4,h5,h6,[role="heading"]');
					return found ? { tag: found.tagName, parent: button.parentElement === found } : null;
				});
			expect(heading).toEqual({ tag: 'H3', parent: true });
		});

		test('panel uses role="region" with aria-labelledby when open [old-acc-15]', async ({ page }) => {
			const firstItem = items(page).first();

			await expect(page.locator('[role="region"]').first()).toHaveAttribute('data-closed', '');

			await trigger(firstItem).click();
			await expect(firstItem.locator('[role="region"]')).toHaveAttribute('data-open', '');

			const triggerId = await trigger(firstItem).getAttribute('id');
			expect(triggerId).toMatch(/^brn-accordion-trigger-/);
			await expect(firstItem.locator('[role="region"]')).toHaveAttribute('aria-labelledby', triggerId ?? '');

			await trigger(firstItem).click();
			await expect(firstItem.locator('[role="region"]')).toHaveAttribute('data-closed', '');
		});
	});

	test.describe('single accordion (default)', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'accordion-next--default');
			await verifyAccordionSetup(page);
		});

		test('starts closed and is vertical by default [old-acc-16]', async ({ page }) => {
			const [firstItem, secondItem, thirdItem] = firstThree(page);

			await expect(page.locator('hlm-accordion')).toHaveAttribute('data-orientation', 'vertical');
			await verifyStateClosed(firstItem);
			await verifyStateClosed(secondItem);
			await verifyStateClosed(thirdItem);
		});

		test('only one open at a time (click) [old-acc-17]', async ({ page }) => {
			const [firstItem, secondItem, thirdItem] = firstThree(page);

			await trigger(firstItem).click();
			await verifyStateOpen(firstItem);
			await verifyStateClosed(secondItem);
			await verifyStateClosed(thirdItem);
			await expect(page.locator('hlm-accordion-item[data-open]')).toHaveCount(1);

			await trigger(secondItem).click();
			await verifyStateClosed(firstItem);
			await verifyStateOpen(secondItem);
			await verifyStateClosed(thirdItem);

			await trigger(secondItem).click();
			await verifyStateClosed(firstItem);
			await verifyStateClosed(secondItem);
			await verifyStateClosed(thirdItem);

			await trigger(thirdItem).click();
			await verifyStateClosed(firstItem);
			await verifyStateClosed(secondItem);
			await verifyStateOpen(thirdItem);
		});

		test('Space/Enter toggles like a button [old-acc-18]', async ({ page }) => {
			const [firstItem] = firstThree(page);

			await trigger(firstItem).focus();

			await page.keyboard.press('Space');
			await verifyStateOpen(firstItem);

			await page.keyboard.press('Space');
			await verifyStateClosed(firstItem);

			await page.keyboard.press('Enter');
			await verifyStateOpen(firstItem);

			await page.keyboard.press('Enter');
			await verifyStateClosed(firstItem);
		});

		test('slides a panel open to its content height and closed again [ng-acc-12]', async ({ page }) => {
			const [firstItem] = firstThree(page);
			const panel = content(firstItem);

			await trigger(firstItem).click();
			await expect(panel).toHaveAttribute('data-open', '');
			await expect
				.poll(() =>
					panel.evaluate((element) => (element as HTMLElement).style.getPropertyValue('--accordion-panel-height')),
				)
				.toBe('auto');
			const open = await heightOf(panel);
			expect(open).toBeGreaterThan(20);

			await trigger(firstItem).click();
			await expect.poll(() => heightOf(panel)).toBeLessThan(open);
			await expect(panel).toBeHidden();
		});
	});

	test.describe('multiple accordion', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'accordion-next--multiple');
			await expect(items(page)).toHaveCount(3);
		});

		test('allows multiple items to remain open [old-acc-19]', async ({ page }) => {
			const [firstItem, secondItem, thirdItem] = firstThree(page);

			await verifyStateClosed(firstItem);
			await verifyStateClosed(secondItem);
			await verifyStateClosed(thirdItem);

			await trigger(firstItem).click();
			await verifyStateOpen(firstItem);
			await verifyStateClosed(secondItem);
			await verifyStateClosed(thirdItem);

			await trigger(secondItem).click();
			await verifyStateOpen(firstItem);
			await verifyStateOpen(secondItem);
			await verifyStateClosed(thirdItem);

			await trigger(thirdItem).click();
			await verifyStateOpen(firstItem);
			await verifyStateOpen(secondItem);
			await verifyStateOpen(thirdItem);

			await trigger(secondItem).click();
			await verifyStateOpen(firstItem);
			await verifyStateClosed(secondItem);
			await verifyStateOpen(thirdItem);
		});
	});

	test.describe('keyboard between headers', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'accordion-next--default');
			await verifyAccordionSetup(page);
		});

		test('the arrow keys, Home and End leave focus on the header, as in Base UI [ng-acc-5, ng-acc-6]', async ({
			page,
		}) => {
			const [firstItem, secondItem] = firstThree(page);

			await trigger(secondItem).focus();
			for (const key of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageDown', 'PageUp']) {
				await page.keyboard.press(key);
				await expect(trigger(secondItem)).toBeFocused();
			}
			await verifyStateClosed(firstItem);
			await verifyStateClosed(secondItem);
		});

		test('Tab/Shift+Tab include inner focusables in page order [old-acc-22, ng-acc-7]', async ({ page }) => {
			const [firstItem, secondItem, thirdItem] = firstThree(page);

			await trigger(firstItem).click();
			await trigger(firstItem).focus();

			await page.keyboard.press('Tab');
			await expect(trigger(secondItem)).toBeFocused();

			await page.keyboard.press('Tab');
			await expect(trigger(thirdItem)).toBeFocused();

			await page.keyboard.press('Shift+Tab');
			await page.keyboard.press('Shift+Tab');
			await expect(trigger(firstItem)).toBeFocused();
		});
	});

	test.describe('arrow key navigation, the 1.x keyboard', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'accordion-next--arrow-key-navigation');
		});

		test('the arrow keys, Home and End move focus between the enabled headers and wrap [ng-acc-30]', async ({
			page,
		}) => {
			const headers = page.locator('#arrow-keys [brnAccordionTrigger]');
			const [first, disabled, third, fourth] = [headers.nth(0), headers.nth(1), headers.nth(2), headers.nth(3)];
			await expect(disabled).toBeDisabled();

			await first.focus();
			await page.keyboard.press('ArrowDown');
			await expect(third).toBeFocused();
			await page.keyboard.press('ArrowDown');
			await expect(fourth).toBeFocused();
			await page.keyboard.press('ArrowDown');
			await expect(first).toBeFocused();
			await page.keyboard.press('ArrowUp');
			await expect(fourth).toBeFocused();
			await page.keyboard.press('Home');
			await expect(first).toBeFocused();
			await page.keyboard.press('End');
			await expect(fourth).toBeFocused();
			await page.keyboard.press('ArrowRight');
			await expect(fourth).toBeFocused();

			for (const header of [first, third, fourth]) {
				await expect(header).toHaveAttribute('aria-expanded', 'false');
				await expect(header).not.toHaveAttribute('tabindex');
			}
		});

		test('Tab still stops on every enabled header, and a field in a panel keeps its keys [ng-acc-30]', async ({
			page,
		}) => {
			const headers = page.locator('#arrow-keys [brnAccordionTrigger]');
			const [first, third, fourth] = [headers.nth(0), headers.nth(2), headers.nth(3)];
			const field = page.getByRole('textbox', { name: 'Answer' });

			await first.focus();
			await page.keyboard.press('Tab');
			await expect(third).toBeFocused();
			await page.keyboard.press('Tab');
			await expect(fourth).toBeFocused();
			await page.keyboard.press('Shift+Tab');
			await page.keyboard.press('Shift+Tab');
			await expect(first).toBeFocused();

			await page.keyboard.press('Enter');
			await expect(field).toBeVisible();
			await page.keyboard.press('Tab');
			await expect(field).toBeFocused();
			for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
				await page.keyboard.press(key);
				await expect(field).toBeFocused();
			}
			await expect(first).toHaveAttribute('aria-expanded', 'true');
		});

		test('a horizontal accordion moves with ArrowRight and ArrowLeft [ng-acc-30]', async ({ page }) => {
			const headers = page.locator('#arrow-keys-horizontal [brnAccordionTrigger]');
			const [first, second] = [headers.nth(0), headers.nth(1)];

			await first.focus();
			await page.keyboard.press('ArrowRight');
			await expect(second).toBeFocused();
			await page.keyboard.press('ArrowRight');
			await expect(first).toBeFocused();
			await page.keyboard.press('ArrowLeft');
			await expect(second).toBeFocused();
			await page.keyboard.press('ArrowDown');
			await expect(second).toBeFocused();
		});
	});

	test.describe('keyboard guarding with form inputs', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'accordion-next--with-form-inputs');
		});

		test('typing in an input does not toggle accordion [old-acc-23, ng-acc-3]', async ({ page }) => {
			const firstItem = items(page).first();
			const input = firstItem.locator('input');

			await trigger(firstItem).click();
			await verifyStateOpen(firstItem);

			await input.click();
			await input.pressSequentially('John Doe');
			await expect(input).toHaveValue('John Doe');

			await verifyStateOpen(firstItem);

			await input.press('Enter');
			await verifyStateOpen(firstItem);
		});

		test('textarea accepts newlines and accordion stays open [old-acc-24, ng-acc-3]', async ({ page }) => {
			const firstItem = items(page).first();
			const textarea = firstItem.locator('textarea');

			await trigger(firstItem).click();
			await verifyStateOpen(firstItem);

			await textarea.click();
			await textarea.pressSequentially('Line 1');
			await page.keyboard.press('Enter');
			await textarea.pressSequentially('Line 2');
			await expect(textarea).toHaveValue('Line 1\nLine 2');

			await verifyStateOpen(firstItem);
		});

		test('select changes with arrows and does not toggle [old-acc-25, ng-acc-3]', async ({ page }) => {
			const firstItem = items(page).first();

			await trigger(firstItem).click();
			await verifyStateOpen(firstItem);

			await firstItem.locator('select').focus();
			await page.keyboard.press('ArrowDown');
			await expect(firstItem.locator('select')).toBeFocused();
			await firstItem.locator('select').selectOption('Option Two');
			await expect(firstItem.locator('select')).toHaveValue('Option Two');

			await verifyStateOpen(firstItem);
		});

		test('contenteditable text edits do not toggle [old-acc-26, ng-acc-3]', async ({ page }) => {
			const firstItem = items(page).first();
			const editable = firstItem.locator('[contenteditable="true"]');

			await trigger(firstItem).click();
			await verifyStateOpen(firstItem);

			await editable.click();
			await caretToEnd(editable);
			await editable.pressSequentially(' hello');
			await expect(editable).toContainText('hello');

			await verifyStateOpen(firstItem);
		});

		test('modifier combos (Ctrl/Meta/Alt) do not toggle [old-acc-27, ng-acc-3]', async ({ page }) => {
			const firstItem = items(page).first();

			await trigger(firstItem).click();
			await verifyStateOpen(firstItem);
			await trigger(firstItem).focus();

			await page.keyboard.press('Control+ArrowDown');
			await verifyStateOpen(firstItem);

			await page.keyboard.press('Meta+ArrowDown');
			await verifyStateOpen(firstItem);

			await page.keyboard.press('Alt+ArrowDown');
			await verifyStateOpen(firstItem);
			await expect(trigger(firstItem)).toBeFocused();
		});
	});

	test.describe('closed panels are out of the tab order', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'accordion-next--with-tapable');
		});

		test('button should not be focusable when panel is closed (inert) [old-acc-28, ng-acc-4]', async ({ page }) => {
			const firstItem = items(page).nth(0);
			const secondItem = items(page).nth(1);

			await verifyStateClosed(firstItem);
			await expect(content(firstItem)).toHaveAttribute('hidden', '');

			await page.keyboard.press('Tab');
			await expect(trigger(firstItem)).toBeFocused();
			await page.keyboard.press('Tab');
			await expect(trigger(secondItem)).toBeFocused();

			await trigger(firstItem).click();
			await verifyStateOpen(firstItem);
			await trigger(firstItem).focus();
			await page.keyboard.press('Tab');
			await expect(page.locator('[data-testid="not-tapable-when-closed"]')).toBeFocused();

			await trigger(secondItem).click();
			await verifyStateOpen(secondItem);
			await trigger(secondItem).focus();
			await page.keyboard.press('Tab');
			await expect(page.locator('[data-testid="tapable-when-open"]')).toBeFocused();
		});
	});

	test.describe('button state sync', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'accordion-next--button-state-sync');
			await expect(items(page)).toHaveCount(3);
		});

		test('should have the first item open by default, toggle all 3 items by pressing on them, close third item on button click, open third item on button click, close third item on click on its own trigger [old-acc-29]', async ({
			page,
		}) => {
			const [firstItem, secondItem, thirdItem] = firstThree(page);

			await verifyStateOpen(firstItem);
			await verifyStateClosed(secondItem);
			await verifyStateClosed(thirdItem);

			await trigger(firstItem).click();
			await verifyStateClosed(firstItem);
			await trigger(secondItem).click();

			await verifyStateOpen(secondItem);
			await trigger(secondItem).click();
			await verifyStateClosed(secondItem);

			await trigger(thirdItem).click();
			await verifyStateOpen(thirdItem);
			await byText(page, /toggle third item/i).click();
			await verifyStateClosed(thirdItem);
			await byText(page, /toggle third item/i).click();
			await verifyStateOpen(thirdItem);
			await trigger(thirdItem).click();
			await verifyStateClosed(thirdItem);
		});
	});

	test.describe('the accordion value', () => {
		test('binds the open item values two ways [ng-acc-13]', async ({ page }) => {
			await gotoStory(page, 'accordion-next--controlled');
			const [shipping, returns] = [items(page).nth(0), items(page).nth(1)];
			const value = page.locator('#controlled-value');

			await verifyStateClosed(shipping);
			await verifyStateOpen(returns);
			await expect(value).toHaveText('Open: returns');

			await trigger(shipping).click();
			await verifyStateOpen(shipping);
			await expect(value).toHaveText('Open: returns, shipping');

			await page.locator('#controlled-none').click();
			await verifyStateClosed(shipping);
			await verifyStateClosed(returns);
			await expect(value).toHaveText('Open: none');

			await page.locator('#controlled-all').click();
			await verifyStateOpen(shipping);
			await verifyStateOpen(returns);
		});
	});

	test.describe('unmounting and lazy content', () => {
		test('removes a closed panel in a presence, and keeps lazy content once it rendered [ng-acc-14]', async ({
			page,
		}) => {
			await gotoStory(page, 'accordion-next--unmounted');
			const [removed, lazy] = [items(page).nth(0), items(page).nth(1)];

			await expect(page.locator('#unmounted-content')).toHaveCount(0);
			await expect(page.locator('#lazy-inner')).toHaveCount(0);

			await trigger(removed).click();
			await expect(page.locator('#unmounted-content')).toBeVisible();
			await trigger(removed).click();
			await expect(page.locator('#unmounted-content')).toHaveCount(0);

			await trigger(lazy).click();
			await expect(page.locator('#lazy-inner')).toBeVisible();
			await trigger(lazy).click();
			await expect(page.locator('#lazy-content')).toBeHidden();
			await expect(page.locator('#lazy-inner')).toHaveCount(1);
		});
	});

	test.describe('find in page', () => {
		test('opens the item whose closed panel holds the match, and closes the open one [ng-acc-15]', async ({ page }) => {
			await gotoStory(page, 'accordion-next--hidden-until-found');
			const [bread, toast] = [items(page).nth(0), items(page).nth(1)];

			await expect(page.locator('#found-content')).toHaveAttribute('hidden', 'until-found');
			await trigger(bread).click();
			await verifyStateOpen(bread);

			await page.evaluate(() => {
				location.hash = '#found-match';
			});
			await verifyStateOpen(toast);
			await expect(page.locator('#found-match')).toBeVisible();
			await verifyStateClosed(bread);
			await expect(page.locator('#found-first')).toHaveAttribute('hidden', 'until-found');
		});
	});

	test.describe('disabled and locked', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'accordion-next--disabled');
		});

		test('a disabled item and a disabled trigger do nothing and are skipped by Tab [ng-acc-16]', async ({ page }) => {
			const group = page.locator('#disabled hlm-accordion-item');
			const [disabledItem, disabledTrigger, enabled] = [group.nth(0), group.nth(1), group.nth(2)];

			await expect(trigger(disabledItem)).toBeDisabled();
			await expect(trigger(disabledItem)).not.toHaveAttribute('aria-disabled');
			await expect(disabledItem).toHaveAttribute('data-disabled', '');
			await expect(trigger(disabledTrigger)).toBeDisabled();
			await expect(disabledTrigger).not.toHaveAttribute('data-disabled');

			await trigger(disabledItem).click({ force: true });
			await trigger(disabledTrigger).click({ force: true });
			await verifyStateClosed(disabledItem);
			await verifyStateClosed(disabledTrigger);

			await page.keyboard.press('Tab');
			await expect(trigger(enabled)).toBeFocused();
			await page.keyboard.press('Enter');
			await verifyStateOpen(enabled);
		});

		test('the open item of an accordion that may not collapse stays open until another one opens [ng-acc-17]', async ({
			page,
		}) => {
			const group = page.locator('#locked hlm-accordion-item');
			const [first, second] = [group.nth(0), group.nth(1)];

			await verifyStateOpen(first);
			await expect(trigger(first)).toHaveAttribute('aria-disabled', 'true');
			await expect(trigger(first)).not.toHaveAttribute('disabled');
			await trigger(first).focus();
			await expect(trigger(first)).toBeFocused();

			await trigger(first).click({ force: true });
			await page.keyboard.press('Enter');
			await page.keyboard.press('Space');
			await verifyStateOpen(first);

			await trigger(second).click();
			await verifyStateOpen(second);
			await verifyStateClosed(first);
			await expect(trigger(second)).toHaveAttribute('aria-disabled', 'true');
			await expect(trigger(first)).not.toHaveAttribute('aria-disabled');
		});
	});

	test.describe('default accessibility', () => {
		const stories = [
			'default',
			'multiple',
			'with-form-inputs',
			'with-tapable',
			'button-state-sync',
			'controlled',
			'unmounted',
			'hidden-until-found',
			'disabled',
			'arrow-key-navigation',
		];
		for (const story of stories) {
			test(`should have no accessibility violations in ${story} story [old-acc-30, ng-acc-11]`, async ({ page }) => {
				await gotoStory(page, `accordion-next--${story}`);
				await checkA11y(page, STORY_ROOT, {
					rules: {
						'page-has-heading-one': { enabled: false },
						'landmark-one-main': { enabled: false },
					},
				});
				const first = items(page).first();
				if (await trigger(first).isEnabled()) {
					await trigger(first).click();
					await checkA11y(page, STORY_ROOT, {
						rules: {
							'page-has-heading-one': { enabled: false },
							'landmark-one-main': { enabled: false },
						},
					});
				}
			});
		}
	});
});
