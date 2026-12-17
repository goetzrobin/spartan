import type { Locator, Page } from '@playwright/test';
import { STORY_ROOT, byText, checkA11y, expect, gotoStory, test } from '../support';

const TRANSPARENT = 'rgba(0, 0, 0, 0)';
const A11Y = { rules: { 'page-has-heading-one': { enabled: false }, 'landmark-one-main': { enabled: false } } };

const group = (page: Page): Locator => page.getByRole('group');
const city = (page: Page, name: RegExp): Locator => byText(group(page), name);

async function expectOnly(page: Page, ...names: string[]): Promise<void> {
	const buttons = group(page).locator(':scope > button');
	await expect(buttons).not.toHaveCount(0);
	for (const button of await buttons.all()) {
		const text = ((await button.textContent()) ?? '').trim();
		const on = names.includes(text);
		await expect(button).toHaveAttribute('aria-pressed', String(on));
		if (on) await expect(button).toHaveAttribute('data-pressed', '');
		else await expect(button).not.toHaveAttribute('data-pressed');
	}
}

async function expectLine(page: Page, text: RegExp): Promise<void> {
	await expect(byText(page, /(City|Cities) selected/i)).toContainText(text);
}

test.describe('toggle-group-next', () => {
	test('one item is pressed at a time, a second click releases it, and the pressed state is painted [tgg-2, tgg-3, tgg-15, ngtgg-17]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-group-next--default');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expect(page.getByRole('group', { name: 'Text style' })).toHaveAttribute('data-orientation', 'horizontal');
		const bold = page.locator('#bold');
		const italic = page.locator('#italic');
		await page.mouse.move(0, 0);
		await expect(bold).toHaveCSS('background-color', TRANSPARENT);

		await bold.click();
		await expect(bold).toHaveAttribute('aria-pressed', 'true');
		await expect(bold).toHaveAttribute('data-pressed', '');
		await page.mouse.move(0, 0);
		await expect(bold).not.toHaveCSS('background-color', TRANSPARENT);
		await checkA11y(page, STORY_ROOT, A11Y);

		await italic.click();
		await expect(italic).toHaveAttribute('aria-pressed', 'true');
		await expect(bold).toHaveAttribute('aria-pressed', 'false');

		await italic.click();
		await expect(italic).toHaveAttribute('aria-pressed', 'false');
		await page.mouse.move(0, 0);
		await expect(italic).toHaveCSS('background-color', TRANSPARENT);
	});

	test('the group is one tab stop: arrows move and wrap, Home and End jump, Space and Enter press, Tab leaves [ng-tgg-5, tgg-18, tgg-19, tgg-20, tgg-21, tgg-24]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-group-next--default');
		const bold = page.locator('#bold');
		const italic = page.locator('#italic');
		const underline = page.locator('#underline');
		await page.locator('#before').focus();

		await page.keyboard.press('Tab');
		await expect(bold).toBeFocused();
		await expect(bold).toHaveAttribute('tabindex', '0');
		await expect(italic).toHaveAttribute('tabindex', '-1');

		await page.keyboard.press('ArrowRight');
		await expect(italic).toBeFocused();
		await page.keyboard.press('Space');
		await expect(italic).toHaveAttribute('aria-pressed', 'true');

		await page.keyboard.press('ArrowRight');
		await expect(underline).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(underline).toHaveAttribute('aria-pressed', 'true');
		await expect(italic).toHaveAttribute('aria-pressed', 'false');

		await page.keyboard.press('ArrowRight');
		await expect(bold).toBeFocused();
		await page.keyboard.press('ArrowLeft');
		await expect(underline).toBeFocused();
		await page.keyboard.press('Home');
		await expect(bold).toBeFocused();
		await page.keyboard.press('End');
		await expect(underline).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(underline).toBeFocused();

		await page.keyboard.press('Tab');
		await expect(page.locator('#after')).toBeFocused();
		await page.keyboard.press('Shift+Tab');
		await expect(underline).toBeFocused();
	});

	test('a multiple group keeps several items pressed [tgg-13, tgg-14, ngtgg-23]', async ({ page }) => {
		await gotoStory(page, 'toggle-group-next--outline');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expect(group(page)).toHaveAttribute('data-multiple', '');
		await page.locator('#bold').click();
		await page.locator('#italic').click();
		await expect(page.locator('#bold')).toHaveAttribute('aria-pressed', 'true');
		await expect(page.locator('#italic')).toHaveAttribute('aria-pressed', 'true');
		await page.locator('#bold').click();
		await expect(page.locator('#bold')).toHaveAttribute('aria-pressed', 'false');
		await expect(page.locator('#italic')).toHaveAttribute('aria-pressed', 'true');
	});

	test('a vertical group is stacked and moves with Up and Down only [tgg-11, tgg-12, ngtgg-39]', async ({ page }) => {
		await gotoStory(page, 'toggle-group-next--vertical');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expect(group(page)).toHaveAttribute('data-orientation', 'vertical');
		await expect(group(page)).not.toHaveAttribute('aria-orientation');
		const bold = await page.locator('#bold').boundingBox();
		const italic = await page.locator('#italic').boundingBox();
		expect(italic?.y).toBeGreaterThan(bold?.y ?? Number.POSITIVE_INFINITY);
		expect(italic?.x).toBe(bold?.x);

		await page.locator('#bold').focus();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#italic')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#italic')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#bold')).toBeFocused();
		await page.keyboard.press('ArrowUp');
		await expect(page.locator('#underline')).toBeFocused();
	});

	test('a disabled group cannot be pressed or focused, and arrows skip a disabled item [tgg-9, tgg-10, ngtgg-3, ngtgg-42]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-group-next--disabled');
		await checkA11y(page, STORY_ROOT, A11Y);
		const allBold = page.locator('#all-bold');
		await expect(page.locator('#all')).toHaveAttribute('data-disabled', '');
		await expect(allBold).toBeDisabled();
		await expect(allBold).toHaveAttribute('aria-disabled', 'true');
		await allBold.click({ force: true });
		await expect(allBold).toHaveAttribute('aria-pressed', 'false');

		await page.keyboard.press('Tab');
		await expect(page.locator('#one-bold')).toBeFocused();
		await expect(page.locator('#one-italic')).toBeDisabled();
		await expect(page.locator('#one-bold')).toHaveAttribute('aria-disabled', 'false');
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#one-underline')).toBeFocused();
		await page.keyboard.press('ArrowLeft');
		await expect(page.locator('#one-bold')).toBeFocused();
	});

	test('a group that cancels never changes, and an item that cancels keeps the group as it was [tgg-23]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-group-next--cancelled');
		await checkA11y(page, STORY_ROOT, A11Y);
		await page.locator('#locked-bold').click();
		await page.locator('#locked-italic').click();
		await expect(page.locator('#locked-bold')).toHaveAttribute('aria-pressed', 'false');
		await expect(page.locator('#locked-italic')).toHaveAttribute('aria-pressed', 'false');

		await page.locator('#partly-bold').click();
		await expect(page.locator('#partly-bold')).toHaveAttribute('aria-pressed', 'false');
		await page.locator('#partly-italic').click();
		await expect(page.locator('#partly-italic')).toHaveAttribute('aria-pressed', 'true');
		await page.locator('#partly-bold').click();
		await expect(page.locator('#partly-bold')).toHaveAttribute('aria-pressed', 'false');
		await expect(page.locator('#partly-italic')).toHaveAttribute('aria-pressed', 'true');
	});

	test.describe('1.x: single', () => {
		test.beforeEach(async ({ page }) => {
			await gotoStory(page, 'toggle-group-next--toggle-group-single');
			await checkA11y(page, STORY_ROOT, A11Y);
			await expectLine(page, /sparta/i);
			await expect(group(page).locator(':scope > button')).toHaveCount(4);
			await expectOnly(page, 'Sparta');
		});

		test('1. should sparta selected by default. 2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on. 3. click on sparta should not unselect sparta. 4. click on syracuse should unselect sparta and select syracuse 5. click on athens should unselect syracuse and select athens 6. click on set-to-syracuse button should unselect athens and select syracuse 7. click on syracuse should not unselect syracuse [old-tgg-22, ng-tgg-1, ng-tgg-4]', async ({
			page,
		}) => {
			await city(page, /sparta/i).click();
			await expectOnly(page, 'Sparta');
			await expectLine(page, /sparta/i);
			await city(page, /syracuse/i).click();
			await expectOnly(page, 'Syracuse');
			await expectLine(page, /syracuse/i);
			await city(page, /athens/i).click();
			await expectOnly(page, 'Athens');
			await expectLine(page, /athens/i);
			await byText(page, /set to syracuse/i).click();
			await expectOnly(page, 'Syracuse');
			await expectLine(page, /syracuse/i);
			await city(page, /syracuse/i).click();
			await expectOnly(page, 'Syracuse');
			await expectLine(page, /syracuse/i);
		});

		test('8. click on add piraeus should dynamically add the city 9. click on piraeus should unselect syracuse and select piraeus 10. click on piraeus should not unselect piraeus [old-tgg-18, ng-tgg-3]', async ({
			page,
		}) => {
			await city(page, /syracuse/i).click();
			await expectOnly(page, 'Syracuse');
			await byText(page, /add piraeus/i).click();
			await expect(group(page).locator(':scope > button')).toHaveCount(5);
			await city(page, /piraeus/i).click();
			await expectOnly(page, 'Piraeus');
			await expectLine(page, /piraeus/i);
			await city(page, /piraeus/i).click();
			await expectOnly(page, 'Piraeus');
			await expectLine(page, /piraeus/i);
		});

		test('with the keyboard: arrows reach every city, also one added later, and Space and Enter press it [ng-tgg-6]', async ({
			page,
		}) => {
			await page.keyboard.press('Tab');
			await expect(city(page, /sparta/i)).toBeFocused();
			await page.keyboard.press('Space');
			await expectOnly(page, 'Sparta');
			await page.keyboard.press('ArrowLeft');
			await expect(city(page, /syracuse/i)).toBeFocused();
			await page.keyboard.press('Enter');
			await expectOnly(page, 'Syracuse');
			await expectLine(page, /syracuse/i);
			await page.keyboard.press('Space');
			await expectOnly(page, 'Syracuse');

			await byText(page, /add piraeus/i).click();
			await expect(group(page).locator(':scope > button')).toHaveCount(5);
			await city(page, /syracuse/i).focus();
			await page.keyboard.press('ArrowRight');
			await expect(city(page, /piraeus/i)).toBeFocused();
			await page.keyboard.press('Enter');
			await expectOnly(page, 'Piraeus');
			await page.keyboard.press('ArrowRight');
			await expect(city(page, /sparta/i)).toBeFocused();
		});
	});

	test('1.x single nullable: 1. should have no city selected by default. 2. should have toggle-group with role=group and 4 buttons all toggled off. 3. click on sparta should select sparta. 4. click on syracuse should unselect sparta and select syracuse 5. click on athens should unselect syracuse and select athens 6. click on set-to-syracuse button should unselect athens and select syracuse [old-tgg-20]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-group-next--toggle-group-single-nullable');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expectLine(page, /no city selected/i);
		await expect(group(page).locator(':scope > button')).toHaveCount(4);
		await expectOnly(page);
		await city(page, /sparta/i).click();
		await expectOnly(page, 'Sparta');
		await expectLine(page, /sparta/i);
		await city(page, /syracuse/i).click();
		await expectOnly(page, 'Syracuse');
		await city(page, /athens/i).click();
		await expectOnly(page, 'Athens');
		await expectLine(page, /athens/i);
		await byText(page, /set to syracuse/i).click();
		await expectOnly(page, 'Syracuse');
		await expectLine(page, /syracuse/i);
		await city(page, /syracuse/i).click();
		await expectOnly(page);
		await expectLine(page, /no city selected/i);
	});

	test('1.x multiple: 1. should have sparta selected by default. 2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on. 3. click on sparta should not unselect sparta. 4. click on syracuse should keep sparta selected and select syracuse 5. click on athens should keep sparta, syracuse selected and select athens 6. click on syracuse should unselect syracuse, but keep sparta and athens selected 7. click on set-to-syracuse button should unselect all others but syracuse 8. click on syracuse should not unselect syracuse [old-tgg-16, ng-tgg-2]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-group-next--toggle-group-multiple');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expectLine(page, /sparta/i);
		await expectOnly(page, 'Sparta');
		await city(page, /sparta/i).click();
		await expectOnly(page, 'Sparta');
		await city(page, /syracuse/i).click();
		await expectOnly(page, 'Sparta', 'Syracuse');
		await city(page, /athens/i).click();
		await expectOnly(page, 'Sparta', 'Syracuse', 'Athens');
		await expectLine(page, /Sparta,Syracuse,Athens/);
		await city(page, /syracuse/i).click();
		await expectOnly(page, 'Sparta', 'Athens');
		await byText(page, /set to syracuse/i).click();
		await expectOnly(page, 'Syracuse');
		await expectLine(page, /syracuse/i);
		await city(page, /syracuse/i).click();
		await expectOnly(page, 'Syracuse');
	});

	test('1.x multiple nullable: 1. should have no city selected by default. 2. should have toggle-group with role=group and 4 buttons all toggled off. 3. click on sparta should select sparta. 4. click on syracuse should keep sparta selected and select syracuse 5. click on athens should keep sparta, syracuse selected and select athens 6. click on syracuse should unselect syracuse, but keep sparta and athens selected 7. click on set-to-syracuse button should unselect all others but syracuse [old-tgg-14]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-group-next--toggle-group-multiple-nullable');
		await checkA11y(page, STORY_ROOT, A11Y);
		await expectLine(page, /no cities selected/i);
		await expectOnly(page);
		await city(page, /sparta/i).click();
		await expectOnly(page, 'Sparta');
		await city(page, /syracuse/i).click();
		await expectOnly(page, 'Sparta', 'Syracuse');
		await city(page, /athens/i).click();
		await expectOnly(page, 'Sparta', 'Syracuse', 'Athens');
		await city(page, /syracuse/i).click();
		await expectOnly(page, 'Sparta', 'Athens');
		await byText(page, /set to syracuse/i).click();
		await expectOnly(page, 'Syracuse');
		await city(page, /syracuse/i).click();
		await expectOnly(page);
		await expectLine(page, /no cities selected/i);
	});

	test('with the keyboard in a multiple group: each city is reached with an arrow and pressed on its own [ng-tgg-7]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-group-next--toggle-group-multiple-nullable');
		await page.keyboard.press('Tab');
		await expect(city(page, /sparta/i)).toBeFocused();
		await page.keyboard.press('Space');
		await expectOnly(page, 'Sparta');
		await page.keyboard.press('End');
		await page.keyboard.press('Enter');
		await expectOnly(page, 'Sparta', 'Syracuse');
		await page.keyboard.press('Home');
		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('Space');
		await expectOnly(page, 'Sparta', 'Syracuse', 'Athens');
		await page.keyboard.press('End');
		await page.keyboard.press('Enter');
		await expectOnly(page, 'Sparta', 'Athens');
		await page.keyboard.press('Tab');
		await expect(byText(page, /set to syracuse/i)).toBeFocused();
		await page.keyboard.press('Space');
		await expectOnly(page, 'Syracuse');
	});

	test('1.x form: 1. should sparta selected by default. 2. should have toggle-group with role=group and 3 buttons toggled off and sparta toggled on. 3. click on sparta should not unselect sparta. 4. click on syracuse should unselect sparta and select syracuse [old-tgg-13, tgg-22]', async ({
		page,
	}) => {
		await gotoStory(page, 'toggle-group-next--toggle-group-form');
		await checkA11y(page, STORY_ROOT, A11Y);
		const selected = page.getByTestId('selectedCity');
		await expect(selected).toContainText(/sparta/i);
		await expect(group(page).locator(':scope > button')).toHaveCount(4);
		await expectOnly(page, 'Sparta');
		await city(page, /sparta/i).click();
		await expectOnly(page, 'Sparta');
		await expect(selected).toContainText(/sparta/i);
		await city(page, /syracuse/i).click();
		await expectOnly(page, 'Syracuse');
		await expect(selected).toHaveText(/^syracuse$/i);
	});

	test('a disabled group of cities takes no click', async ({ page }) => {
		await gotoStory(page, 'toggle-group-next--toggle-group-disabled');
		await city(page, /sparta/i).click({ force: true });
		await expectOnly(page);
		await expectLine(page, /no city selected/i);
	});
});
