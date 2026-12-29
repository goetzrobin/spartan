import type { Locator } from '@playwright/test';
import { STORY_ROOT, checkA11y, expect, gotoStory, test } from '../support';

const dayName = (label: string): RegExp => new RegExp(`^(Today, )?${label}(, selected)?$`);
const A11Y = { rules: { 'page-has-heading-one': { enabled: false }, 'landmark-one-main': { enabled: false } } };
const STORIES = [
	'default',
	'multiple',
	'range',
	'range-extending',
	'month-and-year-selection',
	'disabled-dates',
	'modifiers',
	'right-to-left',
	'nav-layout',
	'week-numbers',
	'animate',
];

interface Box {
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly bottom: number;
}

async function boxOf(locator: Locator): Promise<Box> {
	await expect(locator).toBeVisible();
	const box = await locator.boundingBox();
	if (box === null) throw new Error('the element has no box');
	return { left: box.x, right: box.x + box.width, top: box.y, bottom: box.y + box.height };
}

const overlaps = (a: Box, b: Box): boolean =>
	a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const sameRow = (a: Box, b: Box): boolean => a.top < b.bottom && b.top < a.bottom;

test.describe('calendar-next', () => {
	for (const story of STORIES) {
		test(`has no accessibility violations: ${story}`, async ({ page }) => {
			await gotoStory(page, `calendar-next--${story}`);
			await checkA11y(page, STORY_ROOT, A11Y);
		});
	}

	test('selects a day with a press and with the keyboard', async ({ page }) => {
		await gotoStory(page, 'calendar-next--default');
		const grid = page.getByRole('grid', { name: 'June 2026' });
		const day = (label: string) => grid.getByRole('button', { name: dayName(label) });
		await expect(day('Thursday, June 18, 2026')).toHaveAttribute('data-selected', '');
		await expect(day('Thursday, June 18, 2026')).toHaveAttribute('tabindex', '0');
		await day('Monday, June 22, 2026').click();
		await expect(day('Monday, June 22, 2026')).toHaveAttribute('data-selected', '');
		await expect(day('Thursday, June 18, 2026')).not.toHaveAttribute('data-selected', '');
		await page.keyboard.press('ArrowRight');
		await expect(day('Tuesday, June 23, 2026')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(day('Tuesday, June 30, 2026')).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(day('Tuesday, June 30, 2026')).toHaveAttribute('data-selected', '');
		await page.keyboard.press('PageDown');
		await expect(page.getByRole('grid', { name: 'July 2026' })).toBeVisible();
		await expect(page.getByRole('button', { name: dayName('Thursday, July 30, 2026') })).toBeFocused();
	});

	test('moves one month with the month buttons', async ({ page }) => {
		await gotoStory(page, 'calendar-next--default');
		await page.getByRole('button', { name: 'Go to the next month' }).click();
		await expect(page.getByRole('grid', { name: 'July 2026' })).toBeVisible();
		await page.getByRole('button', { name: 'Go to the previous month' }).click();
		await page.getByRole('button', { name: 'Go to the previous month' }).click();
		await expect(page.getByRole('grid', { name: 'May 2026' })).toBeVisible();
	});

	test('adds and removes days in the multiple mode', async ({ page }) => {
		await gotoStory(page, 'calendar-next--multiple');
		const day = (label: string) => page.getByRole('button', { name: dayName(label) });
		await expect(page.locator('button[data-selected]')).toHaveCount(3);
		await day('Tuesday, June 16, 2026').click();
		await expect(page.locator('button[data-selected]')).toHaveCount(4);
		await day('Tuesday, June 9, 2026').click();
		await expect(day('Tuesday, June 9, 2026')).not.toHaveAttribute('data-selected', '');
		await expect(page.locator('button[data-selected]')).toHaveCount(3);
	});

	test('picks a day once when Shift and Space are held down and let go', async ({ page }) => {
		await gotoStory(page, 'calendar-next--multiple');
		const selected = page.locator('button[data-selected]');
		await page.getByRole('button', { name: dayName('Tuesday, June 16, 2026') }).click();
		await expect(selected).toHaveCount(4);
		await page.keyboard.press('ArrowRight');
		const day = page.getByRole('button', { name: dayName('Wednesday, June 17, 2026') });
		await expect(day).toBeFocused();
		await page.evaluate(() => {
			document.body.dataset['clicks'] = '0';
			document.addEventListener('click', () => {
				document.body.dataset['clicks'] = String(Number(document.body.dataset['clicks']) + 1);
			});
		});
		await page.keyboard.down('Shift');
		for (let press = 0; press < 4; press++) await page.keyboard.down(' ');
		await expect(selected).toHaveCount(4);
		await page.keyboard.up(' ');
		await page.keyboard.up('Shift');
		await expect(day).toHaveAttribute('data-selected', '');
		await expect(selected).toHaveCount(5);
		await expect(page.locator('body')).toHaveAttribute('data-clicks', '1');
	});

	test('moves the end of a complete range with each press', async ({ page }) => {
		await gotoStory(page, 'calendar-next--range-extending');
		const day = (label: string) => page.getByRole('button', { name: dayName(label) });
		await day('Wednesday, June 17, 2026').click();
		await expect(day('Wednesday, June 17, 2026')).toHaveAttribute('data-range-end', '');
		await expect(day('Friday, June 12, 2026')).toHaveAttribute('data-range-middle', '');
		await day('Wednesday, June 10, 2026').click();
		await expect(day('Wednesday, June 10, 2026')).toHaveAttribute('data-range-end', '');
		await expect(day('Monday, June 8, 2026')).toHaveAttribute('data-range-start', '');
		await day('Monday, June 8, 2026').click();
		await expect(day('Monday, June 8, 2026')).toHaveAttribute('data-range-end', '');
		await expect(page.locator('button[data-range-middle]')).toHaveCount(0);
	});

	test('shows two months and builds a new range from two presses', async ({ page }) => {
		await gotoStory(page, 'calendar-next--range');
		await expect(page.getByRole('grid')).toHaveCount(2);
		const june = page.getByRole('grid', { name: 'June 2026' });
		const day = (label: string) => june.getByRole('button', { name: dayName(label) });
		await expect(day('Monday, June 22, 2026')).toHaveAttribute('data-range-start', '');
		await expect(day('Tuesday, June 23, 2026')).toHaveAttribute('data-range-middle', '');
		await day('Monday, June 8, 2026').click();
		await expect(day('Monday, June 8, 2026')).toHaveAttribute('data-range-start', '');
		await expect(june.locator('button[data-range-middle]:not([data-outside])')).toHaveCount(0);
		await day('Wednesday, June 10, 2026').click();
		await expect(day('Wednesday, June 10, 2026')).toHaveAttribute('data-range-end', '');
		await expect(day('Tuesday, June 9, 2026')).toHaveAttribute('data-range-middle', '');
	});

	test('moves to the month and the year chosen in the selects', async ({ page }) => {
		await gotoStory(page, 'calendar-next--month-and-year-selection');
		await page.getByRole('combobox', { name: 'Choose the Month' }).selectOption({ label: 'Feb' });
		await expect(page.getByRole('grid', { name: 'February 2026' })).toBeVisible();
		await page.getByRole('combobox', { name: 'Choose the Year' }).selectOption('2024');
		await expect(page.getByRole('grid', { name: 'February 2024' })).toBeVisible();
		await expect(page.getByRole('combobox', { name: 'Choose the Year' })).toHaveValue('2024');
		await expect(page.getByRole('button', { name: dayName('Thursday, February 15, 2024') })).toHaveAttribute(
			'tabindex',
			'0',
		);
	});

	test('skips disabled days with the keyboard and stops at the last allowed month', async ({ page }) => {
		await gotoStory(page, 'calendar-next--disabled-dates');
		const day = (label: string) => page.getByRole('button', { name: dayName(label) });
		await expect(day('Saturday, June 20, 2026')).toBeDisabled();
		await expect(day('Thursday, June 25, 2026')).toBeDisabled();
		await expect(day('Wednesday, June 24, 2026')).toBeEnabled();
		await day('Friday, June 19, 2026').click();
		await page.keyboard.press('ArrowRight');
		await expect(day('Monday, June 22, 2026')).toBeFocused();
		await expect(day('Friday, June 19, 2026')).toHaveAttribute('data-selected', '');
		const next = page.getByRole('button', { name: 'Go to the next month' });
		await next.click();
		await expect(page.getByRole('grid', { name: 'July 2026' })).toBeVisible();
		await expect(next).toBeDisabled();
	});

	test('hides days, names custom modifiers and stays between the first and the last month', async ({ page }) => {
		await gotoStory(page, 'calendar-next--modifiers');
		const calendar = page.locator('#modifiers');
		const day = (label: string) => calendar.getByRole('button', { name: dayName(label) });
		const hidden = calendar.locator('[role="gridcell"][data-hidden]');
		await expect(hidden).toHaveCount(3);
		await expect(hidden.first()).toHaveCSS('visibility', 'hidden');
		await expect(hidden.locator('button')).toHaveCount(0);
		await expect(day('Wednesday, June 10, 2026')).toHaveCount(0);
		await expect(day('Sunday, May 31, 2026')).toHaveCount(0);
		await expect(day('Wednesday, July 1, 2026')).toBeVisible();
		await day('Tuesday, June 9, 2026').click();
		await page.keyboard.press('ArrowRight');
		await expect(day('Friday, June 12, 2026')).toBeFocused();
		await expect(calendar.locator('[role="gridcell"][data-modifiers="booked"]')).toHaveCount(2);
		await expect(day('Monday, June 8, 2026')).toHaveCSS('text-decoration-line', 'line-through');
		await expect(day('Friday, June 12, 2026')).toHaveCSS('text-decoration-line', 'none');
		await expect(calendar.getByRole('button', { name: 'Go to the previous month' })).toBeDisabled();
		const next = calendar.getByRole('button', { name: 'Go to the next month' });
		await next.click();
		await expect(calendar.getByRole('grid', { name: 'July 2026' })).toBeVisible();
		await expect(next).toBeDisabled();
	});

	test('moves to the next day with the left arrow in a right-to-left calendar', async ({ page }) => {
		await gotoStory(page, 'calendar-next--right-to-left');
		const selected = page.locator('button[data-selected]');
		await expect(selected).toHaveCount(1);
		const before = await selected.getAttribute('data-brn-calendar-day');
		await selected.focus();
		await page.keyboard.press('ArrowLeft');
		const focused = page.locator('button[data-brn-calendar-day]:focus');
		await expect(focused).toHaveAttribute('data-brn-calendar-day', '2026-5-19');
		expect(before).toBe('2026-5-18');
		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('ArrowRight');
		await expect(focused).toHaveAttribute('data-brn-calendar-day', '2026-5-17');
	});

	test('puts the month buttons around the caption, or both after it, without covering it', async ({ page }) => {
		await gotoStory(page, 'calendar-next--nav-layout');
		for (const layout of ['around', 'after'] as const) {
			const calendar = page.locator(`#${layout}`);
			await expect(calendar).toHaveAttribute('data-nav-layout', layout);
			const caption = await boxOf(calendar.getByText('June 2026', { exact: true }));
			const previous = await boxOf(calendar.getByRole('button', { name: 'Go to the previous month' }));
			const next = await boxOf(calendar.getByRole('button', { name: 'Go to the next month' }));
			expect(caption.right - caption.left, `${layout}: the caption text has a width`).toBeGreaterThan(20);
			expect(sameRow(previous, caption), `${layout}: previous is on the caption row`).toBe(true);
			expect(sameRow(next, caption), `${layout}: next is on the caption row`).toBe(true);
			expect(overlaps(previous, caption), `${layout}: previous covers the caption`).toBe(false);
			expect(overlaps(next, caption), `${layout}: next covers the caption`).toBe(false);
			expect(overlaps(previous, next), `${layout}: the buttons cover each other`).toBe(false);
			expect(next.left, `${layout}: next is right of the caption`).toBeGreaterThanOrEqual(caption.right);
			expect(next.left, `${layout}: next is right of previous`).toBeGreaterThanOrEqual(previous.right);
			if (layout === 'around') {
				expect(previous.right, 'around: previous is left of the caption').toBeLessThanOrEqual(caption.left);
			} else {
				expect(previous.left, 'after: previous is right of the caption').toBeGreaterThanOrEqual(caption.right);
			}
			await calendar.getByRole('button', { name: 'Go to the next month' }).click();
			await expect(calendar.getByRole('grid', { name: 'July 2026' })).toBeVisible();
		}
	});

	test('slides the old months out under working month buttons, and leaves none behind', async ({ page }) => {
		await gotoStory(page, 'calendar-next--animate');
		const calendar = page.locator('#animate');
		const months = calendar.locator('[data-animated-month]');
		await expect(months).toHaveCount(2);
		const next = calendar.getByRole('button', { name: 'Go to the next month' });
		await next.click();
		await next.click();
		await expect(calendar.getByRole('grid', { name: 'August 2026' })).toBeVisible();
		await expect(calendar.getByRole('grid', { name: 'September 2026' })).toBeVisible();
		await expect(months).toHaveCount(2);
		await expect(calendar).toHaveCSS('isolation', 'auto');
	});

	test('runs the animations of the styles, and none with reduced motion', async ({ page }) => {
		await gotoStory(page, 'calendar-next--animate');
		await page.addStyleTag({ content: '[data-motion] { animation-duration: 60s !important; }' });
		const calendar = page.locator('#animate-around');
		const running = (): Promise<string[]> =>
			calendar.evaluate((element) =>
				Array.from(element.querySelectorAll('[data-motion]')).flatMap((part) =>
					part
						.getAnimations()
						.map((animation) => `${part.getAttribute('data-motion')} ${(animation as CSSAnimation).animationName}`),
				),
			);
		await calendar.getByRole('button', { name: 'Go to the next month' }).click();
		await expect
			.poll(running)
			.toEqual(['exit-before exit', 'exit-before exit', 'enter-after enter', 'enter-after enter']);
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await expect(calendar.locator('[data-animated-month]')).toHaveCount(1);
		await calendar.getByRole('button', { name: 'Go to the next month' }).click();
		await expect(calendar.getByRole('grid', { name: 'August 2026' })).toBeVisible();
		await expect(calendar.locator('[data-animated-month]')).toHaveCount(1);
	});

	test('takes a press on both month buttons around the caption during a slide', async ({ page }) => {
		await gotoStory(page, 'calendar-next--animate');
		await page.addStyleTag({ content: '[data-motion] { animation-duration: 60s !important; }' });
		const calendar = page.locator('#animate-around');
		const previous = calendar.getByRole('button', { name: 'Go to the previous month' });
		await previous.click();
		await previous.click();
		await expect(calendar.getByRole('grid', { name: 'April 2026' })).toBeVisible();
		await calendar.getByRole('button', { name: 'Go to the next month' }).click();
		await expect(calendar.getByRole('grid', { name: 'May 2026' })).toBeVisible();
	});

	test('shows the number of each week before its days, in the numbering system', async ({ page }) => {
		await gotoStory(page, 'calendar-next--week-numbers');
		const calendar = page.locator('#week-numbers');
		await expect(calendar.getByRole('rowheader')).toHaveText(['23', '24', '25', '26', '27']);
		await expect(calendar.getByRole('columnheader', { name: 'Week Number' })).toHaveCount(1);
		const number = await boxOf(calendar.getByRole('rowheader', { name: 'Week 25' }));
		const first = await boxOf(calendar.getByRole('button', { name: 'Sunday, June 14, 2026' }));
		const header = await boxOf(calendar.locator('th[abbr="Sunday"]'));
		expect(sameRow(number, first), 'the week number is on the row of its days').toBe(true);
		expect(number.right, 'the week number is before the first day').toBeLessThanOrEqual(first.left + 1);
		expect(Math.abs(header.left - first.left), 'the weekday header is above its days').toBeLessThanOrEqual(1);
		const range = page.locator('#week-range');
		await range.getByRole('button', { name: 'Thursday, June 11, 2026' }).click();
		await range.getByRole('button', { name: 'Wednesday, June 17, 2026' }).click();
		const startRadius = (name: string): Promise<number> =>
			range
				.getByRole('button', { name })
				.evaluate((button) => Number.parseFloat(getComputedStyle(button).borderStartStartRadius));
		await expect
			.poll(() => startRadius('Monday, June 15, 2026'), { message: 'a day in the middle of a range is square' })
			.toBe(0);
		expect(
			await startRadius('Sunday, June 14, 2026'),
			'the first day after the week number is rounded in a range',
		).toBeGreaterThan(0);
		await calendar.getByRole('button', { name: 'Go to the next month' }).click();
		await expect(calendar.getByRole('rowheader')).toHaveText(['27', '28', '29', '30', '31']);
		const numerals = page.locator('#numerals');
		await expect(numerals.getByRole('rowheader')).toHaveText(['٢٣', '٢٤', '٢٥', '٢٦', '٢٧']);
		await expect(numerals.getByText('June ٢٠٢٦', { exact: true })).toBeVisible();
		await expect(numerals.getByRole('button', { name: 'Monday, June ١٥, ٢٠٢٦' })).toHaveText('١٥');
	});
});
