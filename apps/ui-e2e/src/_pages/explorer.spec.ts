import { type Page } from '@playwright/test';
import { expect, EXPLORER_COUNTS, STORY_ROOT, test } from '../support';

async function openExplorer(page: Page, query = ''): Promise<void> {
	await page.goto(`/test${query}`);
	await page.locator(`${STORY_ROOT}[data-test-ready]`).waitFor();
}

/**
 * The event log prints when each event arrived, in seconds since the preview loaded, read from
 * `performance.now()` of the explorer's own window. That clock stands still in a test that ends with rows
 * in the log, so each row reads 0.00s on every run and the final screenshot does not differ by how fast
 * the machine was. The preview's window keeps its clock. `page.clock` cannot do this: `setFixedTime`
 * leaves `performance.now()` running, and `pauseAt` stops the timers the preview needs to load.
 */
async function freezeExplorerClock(page: Page): Promise<void> {
	await page.addInitScript(() => {
		if (window.top === window) performance.now = () => 0;
	});
}

/** The story in the preview has rendered and the explorer shows it: the loading spinner is gone. */
async function previewLoaded(page: Page): Promise<void> {
	const preview = page.locator('iframe[data-explorer=preview]');
	await expect(preview.contentFrame().locator(`${STORY_ROOT}[data-test-ready]`)).toBeAttached();
	await expect(page.locator('[data-explorer=preview-loading]')).toHaveCount(0);
}

async function componentIds(page: Page, group: string): Promise<(string | null)[]> {
	return page
		.locator(`[data-explorer=${group}] li[data-component]`)
		.evaluateAll((items) => items.map((item) => item.getAttribute('data-component')));
}

test.describe('the test explorer at /test', () => {
	test.use({ viewport: { width: 1280, height: 800 }, finalScreenshotMask: EXPLORER_COUNTS });

	test('renders the rail, the story list split into rebuilt, upstream 1.x and replaced 1.x, and the overview', async ({
		page,
	}) => {
		await openExplorer(page);

		await expect(page.getByRole('navigation', { name: 'Explorer' })).toBeVisible();
		await expect(page.locator('[data-explorer=overview]')).toBeVisible();
		await expect(page.locator('[data-explorer=title]')).toHaveText('Overview');

		await expect(page.locator('li[data-component]').first()).toBeVisible();
		const next = await componentIds(page, 'next');
		const upstream = await componentIds(page, 'upstream');
		const legacy = await componentIds(page, 'legacy');
		expect(next).toContain('popover-next');
		expect(next.every((id) => id?.endsWith('-next'))).toBe(true);
		expect(upstream).toContain('sonner');
		expect(upstream).toContain('badge');
		expect(upstream.some((id) => id?.endsWith('-next'))).toBe(false);
		expect(legacy).toContain('popover');
		expect(legacy).toContain('date-picker');
		expect(legacy.every((id) => next.includes(`${id}-next`))).toBe(true);
		await expect(
			page.locator('[data-explorer=upstream]').getByText('1.x from spartan, not rebuilt yet', { exact: true }),
		).toBeVisible();
		await expect(page.locator('li[data-component=popover-next] > button')).toHaveText('Popover');
		await expect(page.locator('li[data-component=popover] > button')).toHaveText('Popover 1.x');
	});

	test('first load stays small: no component lists its stories, nothing waits on a click', async ({ page }) => {
		await openExplorer(page);
		const navigation = page.locator('spartan-explorer-navigation');

		await expect(navigation.locator('li[data-component]').first()).toBeVisible();
		await expect(navigation.locator('li[data-component]:has(> ul)')).toHaveCount(0);
		await expect(navigation.locator('a[data-story]')).toHaveCount(0);
		// A budget, not a timing: a closed component's stories or a hover card per link would push it
		// well past this.
		expect(await navigation.locator('*').count()).toBeLessThan(1000);
		await expect(page.locator('[data-explorer=palette]')).toHaveCount(0);
		await expect(page.locator('iframe')).toHaveCount(0);
	});

	test('choosing a story loads its test page in the iframe and puts it in the URL', async ({ page }) => {
		await openExplorer(page);

		await page.locator('li[data-component=popover-next] > button').click();
		await page.locator('a[data-story="popover-next/default"]').click();

		await expect(page).toHaveURL(/[?&]story=popover-next%2Fdefault/);
		await expect(page.locator('[data-explorer=title]')).toHaveText('Default');
		const preview = page.locator('iframe[data-explorer=preview]');
		await expect(preview).toHaveAttribute('src', '/test/popover-next/default?explorer=1');
		await expect(preview.contentFrame().locator(`${STORY_ROOT}[data-test-ready]`)).toBeAttached();
		await expect(page.locator('[data-explorer=preview-loading]')).toHaveCount(0);
		await expect(page.locator('[data-explorer=try]')).toContainText('Press Open Popover');

		await page.reload();
		await page.locator(`${STORY_ROOT}[data-test-ready]`).waitFor();
		await expect(page.locator('[data-explorer=title]')).toHaveText('Default');
		await expect(page.locator('a[data-story="popover-next/default"]')).toHaveAttribute('aria-current', 'page');
		await previewLoaded(page);
	});

	test('the event log shows the open and the close of a popover in the preview, with their reasons', async ({
		page,
	}) => {
		await freezeExplorerClock(page);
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
		await expect(log.locator('[data-slot=explorer-event-time]')).toHaveText(['0.00s', '0.00s']);
	});

	test('a dialog opened from code reports its open and close too', async ({ page }) => {
		await freezeExplorerClock(page);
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
		await expect(log.locator('[data-slot=explorer-event-time]')).toHaveText(['0.00s', '0.00s', '0.00s']);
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
		await previewLoaded(page);
	});

	test.describe('below 1024px', () => {
		test.use({ viewport: { width: 390, height: 780 } });

		test('the story list and the controls open as drawers', async ({ page }) => {
			await openExplorer(page);
			await expect(page.locator('[data-explorer=navigation-column]')).toBeHidden();

			await page.locator('[data-explorer=open-navigation]').click();
			const navigation = page.locator('[data-explorer=navigation-sheet]');
			await expect(navigation).toBeVisible();
			await navigation.locator('li[data-component=tooltip-next] > button').click();
			await navigation.locator('a[data-story="tooltip-next/default"]').click();

			await expect(navigation).toBeHidden();
			await expect(page).toHaveURL(/[?&]story=tooltip-next%2Fdefault/);
			await previewLoaded(page);

			await page.locator('[data-explorer=open-inspector]').click();
			const inspector = page.locator('[data-explorer=inspector-sheet]');
			await expect(inspector).toBeVisible();
			await expect(inspector.locator('[data-explorer=try]')).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(inspector).toBeHidden();
		});
	});
});
