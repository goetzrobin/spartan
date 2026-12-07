import { type Page } from '@playwright/test';
import { expect, STORY_ROOT, test } from '../support';

const NEW_OVERLAYS = [
	'alert-dialog-next',
	'context-menu-next',
	'dialog-next',
	'dropdown-menu-next',
	'hover-card-next',
	'menubar-next',
	'navigation-menu-next',
	'popover-next',
	'tooltip-next',
];

async function openExplorer(page: Page, query = ''): Promise<void> {
	await page.goto(`/test${query}`);
	await page.locator(`${STORY_ROOT}[data-test-ready]`).waitFor();
}

test.describe('the test explorer at /test', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test('renders the rail, the story list with the new overlays first, and the overview', async ({ page }) => {
		await openExplorer(page);

		await expect(page.getByRole('navigation', { name: 'Explorer' })).toBeVisible();
		await expect(page.locator('[data-explorer=overview]')).toBeVisible();
		await expect(page.locator('[data-explorer=title]')).toHaveText('Overview');

		const components = page.locator('li[data-component]');
		await expect(components.first()).toBeVisible();
		const ids = await components.evaluateAll((items) => items.map((item) => item.getAttribute('data-component')));
		expect(ids.slice(0, NEW_OVERLAYS.length)).toEqual(NEW_OVERLAYS);
		expect(ids.length).toBeGreaterThan(NEW_OVERLAYS.length);
	});

	test('first load stays small: only the new overlays list their stories, nothing waits on a click', async ({
		page,
	}) => {
		await openExplorer(page);
		const navigation = page.locator('spartan-explorer-navigation');

		const expanded = navigation.locator('li[data-component]:has(> ul)');
		await expect(expanded).toHaveCount(NEW_OVERLAYS.length);
		const links = await navigation
			.locator('a[data-story]')
			.evaluateAll((items) => items.map((item) => item.getAttribute('data-story')?.split('/')[0]));
		expect(new Set(links)).toEqual(new Set(NEW_OVERLAYS));
		// A budget, not a timing: the sidebar renders about 720 elements; a closed component's stories
		// or a hover card per link would push it well past this.
		expect(await navigation.locator('*').count()).toBeLessThan(1000);
		await expect(page.locator('[data-explorer=palette]')).toHaveCount(0);
		await expect(page.locator('iframe')).toHaveCount(0);
	});

	test('choosing a story loads its test page in the iframe and puts it in the URL', async ({ page }) => {
		await openExplorer(page);

		await page.locator('a[data-story="popover-next/default"]').click();

		await expect(page).toHaveURL(/[?&]story=popover-next%2Fdefault/);
		await expect(page.locator('[data-explorer=title]')).toHaveText('Default');
		const preview = page.locator('iframe[data-explorer=preview]');
		await expect(preview).toHaveAttribute('src', '/test/popover-next/default?explorer=1');
		await expect(preview.contentFrame().locator(`${STORY_ROOT}[data-test-ready]`)).toBeAttached();
		await expect(page.locator('[data-status=ready]')).toHaveText('ready');
		await expect(page.locator('[data-explorer=try]')).toContainText('Press Open Popover');

		await page.reload();
		await page.locator(`${STORY_ROOT}[data-test-ready]`).waitFor();
		await expect(page.locator('[data-explorer=title]')).toHaveText('Default');
		await expect(page.locator('a[data-story="popover-next/default"]')).toHaveAttribute('aria-current', 'page');
	});

	test('the event log shows the open and the close of a popover in the preview, with their reasons', async ({
		page,
	}) => {
		await openExplorer(page, '?story=popover-next/default');
		const frame = page.locator('iframe[data-explorer=preview]').contentFrame();
		await frame.locator(`${STORY_ROOT}[data-test-ready]`).waitFor();
		const log = page.locator('[data-explorer=event-log] [data-slot=explorer-event]');

		await frame.locator('#edit-profile').click();
		await expect(frame.getByRole('dialog')).toBeVisible();
		await expect(log.first()).toContainText('open · trigger-press');

		await frame.locator('#edit-profile').press('Escape');
		await expect(log.first()).toContainText('close · escape-key');
		await expect(log).toHaveCount(2);
		await expect(page.locator('[data-status=events]')).toHaveText('2 events');
	});

	test('a dialog opened from code reports its open and close too', async ({ page }) => {
		await openExplorer(page, '?story=dialog-next/dynamic-component');
		const frame = page.locator('iframe[data-explorer=preview]').contentFrame();
		await frame.locator(`${STORY_ROOT}[data-test-ready]`).waitFor();
		const log = page.locator('[data-explorer=event-log] [data-slot=explorer-event]');

		await frame.locator('#select-user').click();
		await expect(frame.getByRole('dialog')).toBeVisible();
		await expect(log.first()).toContainText('open · open-input');

		await page.keyboard.press('Escape');
		await expect(frame.getByRole('dialog')).toBeHidden();
		// Escape requests the close; the service then closes the dialog through its `open` input.
		await expect(log.nth(0)).toContainText('close · open-input');
		await expect(log.nth(1)).toContainText('close · escape-key');
		await expect(log.nth(2)).toContainText('open · open-input');
	});

	test('the filter narrows the list to the matching components and stories', async ({ page }) => {
		await openExplorer(page);
		const filter = page.locator('input[data-explorer=filter]');

		await filter.fill('tooltip');
		const components = page.locator('li[data-component]');
		await expect(components).toHaveCount(3);
		await expect(components.nth(0)).toHaveAttribute('data-component', 'popover-next');
		await expect(components.nth(0).locator('a[data-story]')).toHaveText(['Escape With Tooltip']);
		await expect(components.nth(1)).toHaveAttribute('data-component', 'tooltip-next');
		await expect(components.nth(2)).toHaveAttribute('data-component', 'tooltip');

		await filter.fill('nested submenus');
		await expect(page.locator('a[data-story]')).toHaveCount(2);
		await expect(page.locator('a[data-story="dropdown-menu-next/nested-submenus"]')).toBeVisible();

		await filter.fill('no such story');
		await expect(components).toHaveCount(0);
		await expect(page.locator('[data-explorer=no-match]')).toBeVisible();
	});

	test('the command palette opens with Control+K and jumps to a story', async ({ page }) => {
		await openExplorer(page);

		await page.keyboard.press('Control+k');
		const palette = page.locator('[data-explorer=palette]');
		await expect(palette).toBeVisible();
		await page.keyboard.type('hover card sides');
		await page.keyboard.press('Enter');

		await expect(palette).toBeHidden();
		await expect(page).toHaveURL(/[?&]story=hover-card-next%2Fsides/);
	});

	test.describe('below 1024px', () => {
		test.use({ viewport: { width: 390, height: 780 } });

		test('the story list and the controls open as drawers', async ({ page }) => {
			await openExplorer(page);
			await expect(page.locator('li[data-component]')).toHaveCount(0);

			await page.locator('[data-explorer=open-navigation]').click();
			const navigation = page.locator('[data-explorer=navigation-sheet]');
			await expect(navigation).toBeVisible();
			await navigation.locator('a[data-story="tooltip-next/default"]').click();

			await expect(navigation).toBeHidden();
			await expect(page).toHaveURL(/[?&]story=tooltip-next%2Fdefault/);

			await page.locator('[data-explorer=open-inspector]').click();
			const inspector = page.locator('[data-explorer=inspector-sheet]');
			await expect(inspector).toBeVisible();
			await expect(inspector.locator('[data-explorer=try]')).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(inspector).toBeHidden();
		});
	});
});
