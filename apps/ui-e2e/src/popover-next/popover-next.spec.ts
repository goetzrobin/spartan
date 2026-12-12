import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const a11yRules = {
	rules: {
		'page-has-heading-one': { enabled: false },
		'landmark-one-main': { enabled: false },
	},
};

const versions = [
	{ name: '1.x', prefix: 'popover', fixed: false },
	{ name: 'next', prefix: 'popover-next', fixed: true },
] as const;

for (const version of versions) {
	test.describe(`compared on 1.x and next: ${version.name}`, () => {
		test.beforeEach(() => {
			test.fail(!version.fixed, `known 1.x bug, fixed in popover-next`);
		});

		test('centred content too wide for the edge moves inward and keeps its width (spartan-ng/spartan#1866)', async ({
			page,
		}) => {
			await gotoStory(page, `${version.prefix}--wide-centered-near-edge`);
			await page.locator('#wide-trigger').click();
			const dialog = page.getByRole('dialog');
			await expect.poll(() => dialog.evaluate((element) => element.getAnimations().length)).toBe(0);
			const box = await dialog.boundingBox();
			const viewport = page.viewportSize();
			expect(box?.width).toBeCloseTo(560, 0);
			expect(box?.x).toBeGreaterThanOrEqual(0);
			expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(viewport?.width ?? 0);
		});

		test('a card can be the trigger, from the mouse and the keyboard (spartan-ng/spartan#1781)', async ({ page }) => {
			await gotoStory(page, `${version.prefix}--non-button-trigger`);
			const card = page.locator('#card-trigger');
			await card.click();
			await expect(page.getByRole('dialog')).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await card.focus();
			await page.keyboard.press('Enter');
			await expect(page.getByRole('dialog')).toBeVisible();
		});
	});
}

test.describe('popover-next--default', () => {
	test.beforeEach(async ({ page }) => {
		await gotoStory(page, 'popover-next--default');
	});

	test('opens from the trigger, is labelled by its title, and returns focus when closed [conformance-18, conformance-20, conformance-21, title-2]', async ({
		page,
	}) => {
		await checkA11y(page, STORY_ROOT, a11yRules);
		const trigger = page.locator('#edit-profile');
		await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
		await trigger.click();
		const dialog = page.getByRole('dialog', { name: 'Dimensions' });
		await expect(dialog).toBeVisible();
		await expect(dialog).toHaveAttribute('data-side', 'bottom');
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await page.locator('#popover-close').click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});

	test('a press outside closes it and still reaches the button underneath [old-pop-27]', async ({ page }) => {
		await page.locator('#edit-profile').click();
		await page.locator('#outside-action').click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page.locator('#outside-click-count')).toHaveText('Outside clicks: 1');
	});

	test('fades out on close without flashing back before it is removed', async ({ page }) => {
		// Opening with Enter puts focus on the input inside; on close the input's focus styles start
		// their own, longer transition. Neither that nor the end of the exit animation may bring the
		// popup back to full opacity before it leaves the DOM.
		const dialog = page.getByRole('dialog');
		const closeAndSampleFade = async (): Promise<number[]> => {
			await page.locator('#edit-profile').focus();
			await page.keyboard.press('Enter');
			await expect(page.locator('#width')).toBeFocused();
			await expect.poll(() => dialog.evaluate((element) => element.getAnimations().length)).toBe(0);
			await page.evaluate(() => {
				const samples: number[] = [];
				(window as unknown as { __closeOpacity: number[] }).__closeOpacity = samples;
				const sample = () => {
					const popup = document.querySelector('[role="dialog"]');
					if (popup === null) return;
					samples.push(Number(getComputedStyle(popup).opacity));
					requestAnimationFrame(sample);
				};
				requestAnimationFrame(sample);
			});
			await page.keyboard.press('Escape');
			await expect(dialog).toHaveCount(0);
			const samples = await page.evaluate(() => (window as unknown as { __closeOpacity: number[] }).__closeOpacity);
			const firstFaded = samples.findIndex((opacity) => opacity < 1);
			return firstFaded === -1 ? [] : samples.slice(firstFaded);
		};
		// A busy runner can deliver no frame for the whole 100 ms exit, so a close that was not
		// seen fading to the end is tried again. A flash back fails in whichever close shows it.
		const sawWholeFade = (fading: number[]) => fading.length > 1 && (fading.at(-1) ?? 1) < 0.1;
		let fading: number[] = [];
		for (let attempt = 0; attempt < 5 && !sawWholeFade(fading); attempt++) {
			fading = await closeAndSampleFade();
			for (let frame = 1; frame < fading.length; frame++) {
				expect(fading[frame], `opacity in frame ${frame} of the exit: ${fading.join(', ')}`).toBeLessThanOrEqual(
					fading[frame - 1] + 0.01,
				);
			}
		}
		expect(fading.length, `frames seen in the exit: ${fading.join(', ')}`).toBeGreaterThan(1);
		expect(fading.at(-1)).toBeLessThan(0.1);
	});

	test('a non-modal popup takes focus with tabindex -1 and no aria-modal; Close, then a press outside, close it [old-pop-26]', async ({
		page,
	}) => {
		const trigger = page.locator('#edit-profile');
		await trigger.click();
		const dialog = page.getByRole('dialog', { name: 'Dimensions' });
		await expect(dialog).toHaveAttribute('tabindex', '-1');
		await expect(dialog).not.toHaveAttribute('aria-modal');
		await page.locator('#popover-close').click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(trigger).toBeFocused();
		await trigger.click();
		await expect(dialog).toBeVisible();
		await page.mouse.click(5, 5);
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});

	test('Tab to the trigger and Enter opens it non-modal; Escape closes it back to the trigger [old-pop-28]', async ({
		page,
	}) => {
		const trigger = page.locator('#edit-profile');
		await page.keyboard.press('Tab');
		await expect(trigger).toBeFocused();
		await page.keyboard.press('Enter');
		const dialog = page.getByRole('dialog', { name: 'Dimensions' });
		await expect(dialog).toHaveAttribute('tabindex', '-1');
		await expect(dialog).not.toHaveAttribute('aria-modal');
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});

	test('Space opens it, Tab moves through the content, Escape closes it, and Space opens it again [old-pop-29]', async ({
		page,
	}) => {
		const trigger = page.locator('#edit-profile');
		await page.keyboard.press('Tab');
		await expect(trigger).toBeFocused();
		await page.keyboard.press('Space');
		const dialog = page.getByRole('dialog', { name: 'Dimensions' });
		await expect(dialog).toHaveAttribute('tabindex', '-1');
		await expect(dialog).not.toHaveAttribute('aria-modal');
		await expect(page.locator('#width')).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(page.locator('#popover-close')).toBeFocused();
		await page.keyboard.press('Shift+Tab');
		await expect(page.locator('#width')).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(trigger).toBeFocused();
		await page.keyboard.press('Space');
		await expect(dialog).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});

	test('Enter opens it, focus moves inside, Escape closes it [ng-6, old-pop-10, old-pop-11]', async ({ page }) => {
		await page.locator('#edit-profile').focus();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('dialog')).toBeVisible();
		await expect(page.locator('#width')).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page.locator('#edit-profile')).toBeFocused();
	});
});

test.describe('popover-next--escape-with-tooltip', () => {
	test('Escape closes the popover while a tooltip inside it is open', async ({ page }) => {
		await gotoStory(page, 'popover-next--escape-with-tooltip');
		await page.locator('#tooltip-popover-trigger').click();
		await page.locator('#tooltip-button').hover();
		await expect(page.getByRole('tooltip')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});
});

test.describe('popover-next--nested-popover', () => {
	test('pressing inside the inner popover keeps both open; Escape closes the top one first [ngp-48, ngp-49]', async ({
		page,
	}) => {
		await gotoStory(page, 'popover-next--nested-popover');
		await page.locator('#outer-trigger').click();
		await page.locator('#inner-trigger').click();
		await page.locator('#inner-action').click();
		await expect(page.getByRole('dialog')).toHaveCount(2);
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(1);
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});

	test("two popovers open at once have different ids, each named by its trigger's aria-controls [old-pop-20]", async ({
		page,
	}) => {
		await gotoStory(page, 'popover-next--nested-popover');
		await page.locator('#outer-trigger').click();
		await page.locator('#inner-trigger').click();
		const ids = await page.getByRole('dialog').evaluateAll((dialogs) => dialogs.map((dialog) => dialog.id));
		expect(ids).toHaveLength(2);
		expect(ids[0]).not.toBe('');
		expect(new Set(ids).size).toBe(2);
		await expect(page.locator('#outer-trigger')).toHaveAttribute('aria-controls', ids[0]);
		await expect(page.locator('#inner-trigger')).toHaveAttribute('aria-controls', ids[1]);
	});
});

test.describe('popover-next--cancel-close', () => {
	test('with unsaved changes, outside presses and Escape are cancelled, and Save closes (spartan-ng/spartan#1103)', async ({
		page,
	}) => {
		await gotoStory(page, 'popover-next--cancel-close');
		await page.locator('#edit-trigger').click();
		await page.locator('#name').fill('Ada');
		await page.mouse.click(5, 5);
		await expect(page.getByRole('dialog')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toBeVisible();
		await page.locator('#save').click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});
});
