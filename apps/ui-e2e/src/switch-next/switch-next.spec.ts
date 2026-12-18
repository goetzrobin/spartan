import type { Locator, Page } from '@playwright/test';
import { STORY_ROOT, byText, checkA11y, expect, forceClick, gotoStory, test } from '../support';

const LABEL = /Test Switch/i;

function theSwitch(page: Page, labelText: string | RegExp = LABEL): Locator {
	return page.getByRole('switch', { name: labelText, exact: true });
}

async function verifySwitchSetup(page: Page, labelText: string | RegExp = LABEL): Promise<void> {
	await checkA11y(page, STORY_ROOT, {
		rules: {
			'page-has-heading-one': { enabled: false },
			'landmark-one-main': { enabled: false },
		},
	});
	await expect(theSwitch(page, labelText)).toHaveCount(1);
	await expect(theSwitch(page, labelText)).toHaveAttribute('type', 'button');
}

async function verifySwitch(page: Page, checked: boolean, labelText: string | RegExp = LABEL): Promise<void> {
	await expect(theSwitch(page, labelText)).toHaveAttribute('aria-checked', String(checked));
	await expect(theSwitch(page, labelText)).not.toHaveAttribute('value');
	for (const part of [page.locator('hlm-switch').first(), page.locator('hlm-switch-thumb').first()]) {
		await expect(part).toHaveAttribute(checked ? 'data-checked' : 'data-unchecked', '');
		await expect(part).not.toHaveAttribute(checked ? 'data-unchecked' : 'data-checked');
	}
}

// The outermost pixel of a pill's rounded end is outside the button, and Playwright refuses to click there.
async function clickEdge(locator: Locator, edge: 'left' | 'right'): Promise<void> {
	const box = await locator.boundingBox();
	if (!box) throw new Error('The element to click has no box');
	await locator.click({ position: { x: edge === 'left' ? 1 : box.width - 2, y: box.height / 2 } });
}

async function clickOnComponent(page: Page): Promise<void> {
	await verifySwitchSetup(page);
	await verifySwitch(page, false);
	await clickEdge(page.locator('hlm-switch').locator('button'), 'right');
	await verifySwitch(page, true);
	await clickEdge(page.locator('hlm-switch').locator('button'), 'left');
	await verifySwitch(page, false);
}

async function clickOnThumb(page: Page): Promise<void> {
	await verifySwitchSetup(page);
	await verifySwitch(page, false);
	await page.getByRole('switch').click();
	await verifySwitch(page, true);
	await page.getByRole('switch').click();
	await verifySwitch(page, false);
}

async function clickOnLabel(page: Page): Promise<void> {
	await verifySwitchSetup(page);
	await verifySwitch(page, false);
	await byText(page, LABEL).click();
	await verifySwitch(page, true);
	await byText(page, LABEL).click();
	await verifySwitch(page, false);
}

async function tabThenKey(page: Page, key: 'Enter' | 'Space'): Promise<void> {
	await verifySwitchSetup(page);
	await verifySwitch(page, false);
	await page.keyboard.press('Tab');
	await page.keyboard.press(key);
	await verifySwitch(page, true);
	await page.keyboard.press(key);
	await verifySwitch(page, false);
}

test.describe('switch-next', () => {
	test.describe('default', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'switch-next--default');
		});

		test('should toggle switch state on component click [old-sw-32]', async ({ page }) => {
			await clickOnComponent(page);
		});

		test('should show visible focus indication for keyboard users [old-sw-33]', async ({ page }) => {
			const control = theSwitch(page);
			await expect(control).not.toBeFocused();
			await page.keyboard.press('Tab');

			await expect(async () => {
				await expect(control).toBeFocused({ timeout: 0 });
				const styles = await control.evaluate((element) => {
					const computed = window.getComputedStyle(element);
					return { outline: computed.outline, boxShadow: computed.boxShadow, borderColor: computed.borderColor };
				});
				const hasOutline = styles.outline !== 'none' && styles.outline !== '';
				const hasBoxShadow = styles.boxShadow !== 'none' && styles.boxShadow !== '';
				const hasBorder = styles.borderColor !== 'transparent';
				expect(hasOutline || hasBoxShadow || hasBorder).toBe(true);
			}).toPass();
			await expect(control).toHaveAttribute('data-focus-visible', '');

			await page.keyboard.press('Tab');
			await expect(control).not.toBeFocused();
			await expect(control).not.toHaveAttribute('data-focus-visible');
		});

		test('should toggle switch state on thumb click [old-sw-37]', async ({ page }) => {
			await clickOnThumb(page);
		});

		test('should toggle switch state using [Tab][Enter] keys [old-sw-38]', async ({ page }) => {
			await tabThenKey(page, 'Enter');
		});

		test('should toggle switch state using [Tab][Space] keys [old-sw-39]', async ({ page }) => {
			await tabThenKey(page, 'Space');
		});

		test('a pointer click focuses the switch without the keyboard focus mark', async ({ page }) => {
			await theSwitch(page).click();
			await expect(theSwitch(page)).toBeFocused();
			await expect(theSwitch(page)).toHaveAttribute('data-focused', '');
			await expect(theSwitch(page)).not.toHaveAttribute('data-focus-visible');
		});
	});

	test.describe('inside label', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'switch-next--inside-label');
		});

		test('should toggle switch state on component click [old-sw-34]', async ({ page }) => {
			await clickOnComponent(page);
		});

		test('should toggle switch state by clicking on the label [old-sw-40]', async ({ page }) => {
			await clickOnLabel(page);
		});

		test('should toggle switch state on thumb click [old-sw-41]', async ({ page }) => {
			await clickOnThumb(page);
		});

		test('should toggle switch state using [Tab][Enter] keys [old-sw-42]', async ({ page }) => {
			await tabThenKey(page, 'Enter');
		});

		test('should toggle switch state using [Tab][Space] keys [old-sw-43]', async ({ page }) => {
			await tabThenKey(page, 'Space');
		});
	});

	test.describe('labeled with aria-labelledby', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'switch-next--labeled-with-aria-labeled-by');
		});

		test('should toggle switch state on component click [old-sw-35]', async ({ page }) => {
			await clickOnComponent(page);
		});

		test('should toggle switch state by clicking on the label [old-sw-44]', async ({ page }) => {
			await clickOnLabel(page);
		});

		test('should toggle switch state on thumb click [old-sw-45]', async ({ page }) => {
			await clickOnThumb(page);
		});

		test('should toggle switch state using [Tab][Enter] keys [old-sw-46]', async ({ page }) => {
			await tabThenKey(page, 'Enter');
		});

		test('should toggle switch state using [Tab][Space] keys [old-sw-47]', async ({ page }) => {
			await tabThenKey(page, 'Space');
		});
	});

	test.describe('disabled switch', () => {
		const labelText = /Disabled Switch/i;

		test('should not be interactive when disabled [old-sw-36, ng-sw-4]', async ({ page }) => {
			await gotoStory(page, 'switch-next--disabled');
			await verifySwitchSetup(page, labelText);
			await verifySwitch(page, false, labelText);
			await expect(theSwitch(page, labelText)).toBeDisabled();
			await expect(theSwitch(page, labelText)).toHaveAttribute('data-disabled', '');

			await forceClick(page.locator('hlm-switch').locator('button'));
			await byText(page, labelText).click({ force: true });
			await verifySwitch(page, false, labelText);

			await page.keyboard.press('Tab');
			await expect(theSwitch(page, labelText)).not.toBeFocused();

			await expect(byText(page, labelText).locator('xpath=ancestor-or-self::label[1]')).toHaveAttribute(
				'data-disabled',
				'true',
			);
		});
	});

	test.describe('read-only switch', () => {
		test('takes focus and cannot be changed by the user', async ({ page }) => {
			await gotoStory(page, 'switch-next--read-only');
			const control = page.getByRole('switch');
			await expect(control).toHaveAttribute('aria-readonly', 'true');
			await expect(control).toHaveAttribute('aria-checked', 'true');
			await page.keyboard.press('Tab');
			await expect(control).toBeFocused();
			await page.keyboard.press('Space');
			await control.click();
			await byText(page, /Read-only Switch/).click();
			await expect(control).toHaveAttribute('aria-checked', 'true');
		});
	});

	test.describe('form integration', () => {
		test('should reflect changes in form values and touched state [old-sw-48]', async ({ page }) => {
			await gotoStory(page, 'switch-next--form');
			await verifySwitchSetup(page);
			await verifySwitch(page, false);
			await expect(page.locator('hlm-switch')).toHaveClass(/(^|\s)ng-untouched(\s|$)/);

			await page.getByRole('switch').click();
			await verifySwitch(page, true);
			await expect(page.getByTestId('switchValue')).toContainText('true');
			await expect(page.getByTestId('changedValue')).toContainText('true');

			await page.locator('hlm-switch').locator('button').click();
			await verifySwitch(page, false);
			await expect(page.getByTestId('switchValue')).toContainText('false');
			await expect(page.getByTestId('changedValue')).toContainText('false');

			await page.keyboard.press('Tab');
			await page.keyboard.press('Tab');
			await expect(page.locator('hlm-switch')).toHaveClass(/(^|\s)ng-touched(\s|$)/);
			await expect(page.getByRole('switch')).toHaveAttribute('data-touched', '');
		});

		test('starts on when the model is true', async ({ page }) => {
			await gotoStory(page, 'switch-next--form-true');
			await verifySwitch(page, true);
			await page.getByRole('switch').click();
			await expect(page.getByTestId('switchValue')).toContainText('false');
		});

		test('shows the field error and the invalid state after validation, and clears them when turned on', async ({
			page,
		}) => {
			await gotoStory(page, 'switch-next--with-hint-and-error');
			const control = page.getByRole('switch');
			await expect(control).not.toHaveAttribute('aria-invalid');
			await page.getByRole('button', { name: 'Validate' }).click();
			await expect(control).toHaveAttribute('aria-invalid', 'true');
			await expect(control).toHaveAttribute('data-matches-spartan-invalid', 'true');
			await expect(page.getByText('Test switch must be enabled.')).toBeVisible();
			await expect(control).toHaveAccessibleName('Test Switch');

			await control.click();
			await expect(control).not.toHaveAttribute('aria-invalid');
			await page.getByRole('button', { name: 'Reset' }).click();
			await expect(control).toHaveAttribute('aria-checked', 'false');
		});
	});

	test.describe('native form', () => {
		test('blocks an invalid submit, submits value and uncheckedValue, and keeps its state on reset [ng-sw-7]', async ({
			page,
		}) => {
			await gotoStory(page, 'switch-next--native-form');
			const marketing = page.getByRole('switch', { name: 'Marketing emails' });
			const terms = page.getByRole('switch', { name: 'Accept terms' });
			const submitted = page.getByTestId('submitted');

			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(submitted).toHaveText('nothing submitted');

			await terms.click();
			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(submitted).toHaveText('marketing=no terms=on');

			await marketing.click();
			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(submitted).toHaveText('marketing=yes terms=on');

			await page.getByRole('button', { name: 'Reset' }).click();
			await expect(marketing).toHaveAttribute('aria-checked', 'true');
			await expect(terms).toHaveAttribute('aria-checked', 'true');
			await page.getByRole('button', { name: 'Submit' }).click();
			await expect(submitted).toHaveText('marketing=yes terms=on');
		});
	});

	test.describe('controlled', () => {
		test('a canceled change leaves the switch as it was, and an allowed one goes through', async ({ page }) => {
			await gotoStory(page, 'switch-next--controlled');
			const lock = page.getByRole('switch', { name: /Lock/ });
			await expect(lock).toHaveAttribute('aria-checked', 'true');
			await lock.click();
			await expect(page.getByTestId('asked')).toHaveText('asked 1 times');
			await expect(lock).toHaveAttribute('aria-checked', 'true');

			await page.getByRole('switch', { name: 'Allow unlocking' }).click();
			await lock.click();
			await expect(page.getByTestId('asked')).toHaveText('asked 2 times');
			await expect(lock).toHaveAttribute('aria-checked', 'false');
		});
	});

	test.describe('sizes', () => {
		test('the small switch is smaller than the default one', async ({ page }) => {
			await gotoStory(page, 'switch-next--small');
			const small = await page.getByRole('switch', { name: 'small switch' }).boundingBox();
			const normal = await page.getByRole('switch', { name: 'default switch' }).boundingBox();
			expect(small?.width).toBeLessThan(normal?.width ?? 0);
			expect(small?.height).toBeLessThan(normal?.height ?? 0);
		});
	});
});
