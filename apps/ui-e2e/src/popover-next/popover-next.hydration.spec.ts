import { expect, gotoStory, test } from '../support';

const ROUTE = '/test/popover-next/default-open';
const POPUP = '[data-slot="popover-content"]';

function triggerTag(html: string): string {
	const match = /<button\b[^>]*id="default-open-trigger"[^>]*>/.exec(html);
	if (match === null) throw new Error('the server HTML has no trigger');
	return match[0];
}

function attribute(tag: string, name: string): string | null {
	return new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1] ?? null;
}

test.describe('popover-next server rendering and hydration', () => {
	test('the server leaves the defaultOpen popup out and marks the trigger open [ng-23]', async ({ request }) => {
		const html = await (await request.get(ROUTE)).text();
		const trigger = triggerTag(html);
		expect(attribute(trigger, 'aria-expanded')).toBe('true');
		expect(html).not.toContain('data-slot="popover-content"');
		expect(html).not.toContain('data-brn-popover-positioner');
	});

	test('the page hydrates without errors, then shows the popup its trigger points at, with the server ids [ng-22, ng-23]', async ({
		page,
		request,
	}) => {
		const html = await (await request.get(ROUTE)).text();
		const serverTrigger = triggerTag(html);
		const problems: string[] = [];
		page.on('console', (message) => {
			const text = message.text();
			if (/NG0\d{3}/.test(text) || (message.type() === 'error' && /hydrat/i.test(text))) {
				problems.push(`${message.type()}: ${text}`);
			}
		});
		page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));

		await gotoStory(page, 'popover-next--default-open');
		const trigger = page.locator('#default-open-trigger');
		await expect(page.locator('#default-open-text')).toBeVisible();
		await expect(page.locator(POPUP)).toHaveCount(1);
		await expect(trigger).toHaveAttribute('id', attribute(serverTrigger, 'id') ?? '');
		await expect(trigger).toHaveAttribute('aria-controls', attribute(serverTrigger, 'aria-controls') ?? '');
		await expect(page.locator(POPUP)).toHaveAttribute('id', attribute(serverTrigger, 'aria-controls') ?? '');
		expect(problems).toEqual([]);

		await page.locator('#default-open-close').click();
		await expect(page.locator(POPUP)).toHaveCount(0);
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	});
});
