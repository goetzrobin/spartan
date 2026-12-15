import type { Locator, Page } from '@playwright/test';
import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const A11Y = { rules: { 'page-has-heading-one': { enabled: false }, 'landmark-one-main': { enabled: false } } };
const TITLE = 'should give the correct roles and data values to indicators with values and indeterminate if null';

async function width(locator: Locator): Promise<number> {
	const bounds = await locator.boundingBox();
	if (bounds === null) throw new Error('nothing to measure');
	return bounds.width;
}

const STATUS = { loading: 'data-progressing', complete: 'data-complete', indeterminate: 'data-indeterminate' } as const;

async function expectRange(
	page: Page,
	name: RegExp,
	labelledBy: string,
	state: keyof typeof STATUS,
	value: string | null,
) {
	const bar = page.getByRole('progressbar', { name });
	const indicator = bar.locator('hlm-progress-indicator');
	await expect(bar).toHaveAttribute('aria-labelledby', labelledBy);
	await expect(bar).toHaveAttribute('aria-valuemax', '100');
	await expect(bar).toHaveAttribute('aria-valuemin', '0');
	for (const part of [bar, indicator]) {
		await expect(part).toHaveAttribute('data-max', '100');
		for (const [key, attribute] of Object.entries(STATUS)) {
			if (key === state) await expect(part).toHaveAttribute(attribute, '');
			else await expect(part).not.toHaveAttribute(attribute);
		}
		await expect(part).not.toHaveAttribute('data-state');
		if (value === null) await expect(part).not.toHaveAttribute('data-value');
		else await expect(part).toHaveAttribute('data-value', value);
	}
	if (value === null) await expect(bar).not.toHaveAttribute('aria-valuenow');
	else await expect(bar).toHaveAttribute('aria-valuenow', value);
	return { bar, indicator, track: bar.locator('hlm-progress-track') };
}

test.describe('progress-next', () => {
	test.describe('LoadingNotStarted', () => {
		test(`${TITLE} [ng-prg-3, prg-3, old-prg-14]`, async ({ page }) => {
			await gotoStory(page, 'progress-next--loading-not-started');
			await checkA11y(page, STORY_ROOT, A11Y);
			const { bar, indicator } = await expectRange(page, /loading \(not started\)/i, 'loading', 'loading', '0');
			await expect(bar).toHaveAttribute('data-progressing', '');
			expect(await width(indicator)).toBe(0);
		});
	});

	test.describe('LoadingStarted', () => {
		test(`${TITLE} [ng-prg-3, prg-2, old-prg-15]`, async ({ page }) => {
			await gotoStory(page, 'progress-next--loading-started');
			await checkA11y(page, STORY_ROOT, A11Y);
			const { bar, indicator, track } = await expectRange(page, /loading \(started\)/i, 'loading', 'loading', '30');
			await expect(bar).toHaveAttribute('data-progressing', '');
			expect(await width(indicator)).toBeCloseTo((await width(track)) * 0.3, 0);
			expect((await indicator.boundingBox())?.x).toBe((await track.boundingBox())?.x);
		});
	});

	test.describe('Indeterminate', () => {
		test(`${TITLE} [ng-prg-3, ng-prg-1, ngprg-38, old-prg-16]`, async ({ page }) => {
			await gotoStory(page, 'progress-next--indeterminate');
			await checkA11y(page, STORY_ROOT, A11Y);
			const { bar, indicator, track } = await expectRange(
				page,
				/indeterminate/i,
				'indeterminate',
				'indeterminate',
				null,
			);
			await expect(bar).toHaveAttribute('data-indeterminate', '');
			await expect(bar).toHaveAttribute('aria-valuetext', 'indeterminate progress');
			await expect(indicator).toHaveCSS('animation-name', 'indeterminate');
			expect(await indicator.evaluate((element) => (element as HTMLElement).offsetWidth)).toBe(
				await track.evaluate((element) => (element as HTMLElement).offsetWidth),
			);
		});
	});

	test.describe('Complete', () => {
		test(`${TITLE} [ng-prg-3, old-prg-17]`, async ({ page }) => {
			await gotoStory(page, 'progress-next--complete');
			await checkA11y(page, STORY_ROOT, A11Y);
			const { bar, indicator, track } = await expectRange(page, /complete/i, 'complete', 'complete', '100');
			await expect(bar).toHaveAttribute('data-complete', '');
			expect(await width(indicator)).toBe(await width(track));
		});
	});

	test('names the bar by its label part and paints the value and the indicator [prg-11, prg-28, ngprg-1, ngprg-3]', async ({
		page,
	}) => {
		await gotoStory(page, 'progress-next--with-label-and-value');
		const bar = page.getByRole('progressbar', { name: 'Upload progress' });
		await expect(bar).toHaveAttribute('aria-labelledby', 'upload-label');
		await expect(bar).toHaveAttribute('aria-valuenow', '56');
		await expect(bar).toHaveAttribute('aria-valuetext', '56%');
		await expect(page.locator('#upload-value')).toHaveText('56%');
		await expect(page.locator('#upload-value')).toBeVisible();
		await expect(page.locator('#upload-label')).toBeVisible();
		const track = page.locator('#upload-track');
		expect(await width(page.locator('#upload-indicator'))).toBeCloseTo((await width(track)) * 0.56, 0);
		expect((await track.boundingBox())?.height).toBeGreaterThan(0);
		await checkA11y(page, STORY_ROOT, A11Y);
	});

	test('paints a custom range, a number format and a value above the range [prg-14, prg-15, prg-17, prg-18, prg-22]', async ({
		page,
	}) => {
		await gotoStory(page, 'progress-next--custom-range');
		const inside = page.locator('#inside');
		await expect(inside).toHaveAttribute('aria-valuenow', '30');
		await expect(inside).toHaveAttribute('aria-valuetext', '$30.00');
		await expect(page.locator('#inside-value')).toHaveText('$30.00');
		await expect(inside).toHaveAttribute('data-progressing', '');
		expect(await width(page.locator('#inside-indicator'))).toBeCloseTo((await width(inside)) * 0.5, 0);

		const above = page.locator('#above');
		await expect(above).toHaveAttribute('aria-valuenow', '40');
		await expect(above).toHaveAttribute('aria-valuetext', '$40.00');
		await expect(page.locator('#above-value')).toHaveText('$40.00');
		await expect(above).toHaveAttribute('data-complete', '');
		expect(await width(page.locator('#above-indicator'))).toBeCloseTo(await width(above), 0);
		await checkA11y(page, STORY_ROOT, A11Y);
	});

	test('renders a labelled meter with its value and indicator [mtr-13, mtr-28, mtr-5, ngmtr-1, ngmtr-2]', async ({
		page,
	}) => {
		await gotoStory(page, 'progress-next--meter');
		const meter = page.getByRole('meter', { name: 'Storage used' });
		await expect(meter).toHaveAttribute('aria-labelledby', 'storage-label');
		await expect(meter).toHaveAttribute('aria-valuenow', '24');
		await expect(meter).toHaveAttribute('aria-valuemin', '0');
		await expect(meter).toHaveAttribute('aria-valuemax', '100');
		await expect(meter).toHaveAttribute('aria-valuetext', '24%');
		await expect(page.locator('#storage-value')).toHaveText('24%');
		const track = page.locator('#storage-track');
		const indicator = page.locator('#storage-indicator');
		expect(await width(indicator)).toBeCloseTo((await width(track)) * 0.24, 0);
		expect((await indicator.boundingBox())?.x).toBe((await track.boundingBox())?.x);
		await checkA11y(page, STORY_ROOT, A11Y);
	});

	test.describe('in a browser with a German locale', () => {
		test.use({ locale: 'de-DE' });

		test('formats the value and aria-valuetext with the runtime locale [prg-25, mtr-25]', async ({ page }) => {
			const german = new Intl.NumberFormat('de-DE', { style: 'percent' });
			await gotoStory(page, 'progress-next--with-label-and-value');
			await expect(page.locator('#upload-value')).toHaveText(german.format(0.56));
			await expect(page.locator('#upload')).toHaveAttribute('aria-valuetext', german.format(0.56));

			await gotoStory(page, 'progress-next--meter');
			await expect(page.locator('#storage-value')).toHaveText(german.format(0.24));
			await expect(page.locator('#storage')).toHaveAttribute('aria-valuetext', german.format(0.24));
		});
	});
});
