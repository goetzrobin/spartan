import { checkA11y, expect, gotoStory, test } from '../support';

const A11Y = { rules: { 'page-has-heading-one': { enabled: false }, 'landmark-one-main': { enabled: false } } };
const STORIES = [
	'input',
	'date-of-birth',
	'input-closing',
	'in-field',
	'multiple',
	'multiple-input',
	'range',
	'range-input',
];

test.describe('date-picker-next', () => {
	test('passes accessibility checks [old-dp-36]', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--default');
		await checkA11y(page, undefined, A11Y);
	});

	for (const story of STORIES) {
		test(`has no accessibility violations: ${story}`, async ({ page }) => {
			await gotoStory(page, `date-picker-next--${story}`);
			await checkA11y(page, undefined, A11Y);
		});
	}

	test('has no accessibility violations while the popup is open with a date picked', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--default');
		await page.locator('#date').click();
		await page.getByRole('button', { name: 'Monday, June 22, 2026' }).click();
		await expect(page.locator('#date')).toHaveText('Mon Jun 22 2026');
		await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
		await checkA11y(page, undefined, A11Y);
	});

	test('picks a day, stays open and gives focus back on Escape', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--default');
		const trigger = page.locator('#date');
		await expect(trigger).toHaveText('Pick a date');
		await trigger.click();
		await page.getByRole('button', { name: 'Monday, June 22, 2026' }).click();
		await expect(trigger).toHaveText('Mon Jun 22 2026');
		await expect(page.getByRole('grid')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('grid')).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});

	test('closes after a pick with closeOnSelect, and not after a pick in a select', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--date-of-birth');
		await page.locator('#birth').click();
		await page.getByRole('combobox', { name: 'Choose the Year' }).selectOption('1990');
		await expect(page.getByRole('grid', { name: 'June 1990' })).toBeVisible();
		await page.getByRole('button', { name: 'Friday, June 15, 1990' }).click();
		await expect(page.getByRole('grid')).toHaveCount(0);
		await expect(page.locator('#birth')).toHaveText('Fri Jun 15 1990');
	});

	test('gives focus back to the field after a pick in the popup it opened', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--input-closing');
		const field = page.locator('#subscription');
		await field.focus();
		await field.press('ArrowDown');
		await page.getByRole('button', { name: 'Monday, June 22, 2026' }).click();
		await expect(page.getByRole('grid')).toHaveCount(0);
		await expect(field).toBeFocused();
		await expect(field).toHaveValue('22/06/2026');
	});

	test('shows the error of a required date and takes it back after a pick', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--in-field');
		const trigger = page.getByRole('button', { name: 'Date Pick a date' });
		await page.getByRole('button', { name: 'Save' }).click();
		await expect(page.getByRole('alert')).toHaveText('Choose a date.');
		await expect(trigger).toHaveAttribute('aria-invalid', 'true');
		await trigger.click();
		await page.getByRole('button', { name: 'Monday, June 22, 2026' }).click();
		await expect(page.getByRole('button', { name: 'Date Mon Jun 22 2026' })).not.toHaveAttribute(
			'aria-invalid',
			'true',
		);
		await expect(page.getByRole('alert')).toHaveCount(0);
	});

	test('gives the text of the field the room that its buttons leave', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--input');
		const button = await page.getByRole('button', { name: 'Open calendar' }).boundingBox();
		const field = await page.locator('#date-input').boundingBox();
		expect(button?.width).toBeLessThan(40);
		expect(field?.width).toBeGreaterThan(180);
	});

	test('takes a typed date and keeps a text that is not one', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--input');
		const field = page.locator('#date-input');
		await field.fill('15/06/2024');
		await field.press('Enter');
		await expect(field).toHaveValue('15/06/2024');
		await field.blur();
		await expect(field).toHaveValue('Sat Jun 15 2024');
		await page.getByRole('button', { name: 'Clear date' }).click();
		await expect(field).toHaveValue('');
		await expect(field).toBeFocused();
		await field.fill('nope');
		await field.blur();
		await expect(field).toHaveValue('nope');
	});

	test('puts typed ends in order, stays open at the first pick and closes at the second', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--range-input');
		const field = page.locator('#stay-input');
		await field.fill('20/06/2026 - 15/06/2026');
		await field.blur();
		await expect(field).toHaveValue('Mon Jun 15 2026 - Sat Jun 20 2026');
		await page.getByRole('button', { name: 'Clear dates' }).click();
		await expect(field).toHaveValue('');
		await page.getByRole('button', { name: 'Open calendar' }).click();
		await expect(page.getByRole('grid')).toHaveCount(2);
		await page.getByRole('button', { name: 'Monday, June 22, 2026' }).click();
		await expect(field).toHaveValue('Mon Jun 22 2026 - Mon Jun 22 2026');
		await expect(page.getByRole('grid')).toHaveCount(2);
		const july = page.getByRole('grid', { name: 'July' });
		await july.getByRole('button', { name: 'Friday, July 3, 2026' }).click();
		await expect(page.getByRole('grid')).toHaveCount(0);
		await expect(field).toHaveValue('Mon Jun 22 2026 - Fri Jul 03 2026');
	});

	test('takes two dates, refuses a third and closes at the second pick', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--multiple-input');
		const field = page.locator('#dates-input');
		await field.fill('15/06/2026, 17/06/2026');
		await field.blur();
		await expect(field).toHaveValue('Mon Jun 15 2026, Wed Jun 17 2026');
		await field.fill('15/06/2026, 17/06/2026, 18/06/2026');
		await field.blur();
		await expect(field).toHaveAttribute('aria-invalid', 'true');
		await page.getByRole('button', { name: 'Open calendar' }).click();
		await page.getByRole('button', { name: 'Monday, June 22, 2026' }).click();
		await expect(page.getByRole('grid')).toHaveCount(1);
		await page.getByRole('button', { name: 'Tuesday, June 23, 2026' }).click();
		await expect(page.getByRole('grid')).toHaveCount(0);
		await expect(field).toHaveValue('Mon Jun 22 2026, Tue Jun 23 2026');
		await expect(field).not.toHaveAttribute('aria-invalid', 'true');
	});

	test('replaces the date when a user tabs in and types, also after the window was minimized', async ({ page }) => {
		await gotoStory(page, 'date-picker-next--input');
		const field = page.locator('#date-input');
		await field.fill('20/06/2024');
		await field.press('Enter');
		await field.blur();
		await expect(field).toHaveValue('Thu Jun 20 2024');
		// Playwright keeps every page focused, so a window that loses focus fires no blur until this is off.
		const session = await page.context().newCDPSession(page);
		await session.send('Emulation.setFocusEmulationEnabled', { enabled: false });
		await page.getByRole('button', { name: 'Clear date' }).focus();
		await page.keyboard.press('Shift+Tab');
		await expect(field).toHaveValue('20/06/2024');

		const { windowId } = await session.send('Browser.getWindowForTarget');
		await session.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'minimized' } });
		await expect(field).toHaveValue('Thu Jun 20 2024');
		await session.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } });
		await expect(field).toHaveValue('20/06/2024');
		await page.keyboard.press('1');
		await expect(field).toHaveValue('1');
	});
});
