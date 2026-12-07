import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnPopoverHydrationApp, HYDRATION_DOCUMENT } from './__tests__/brn-popover-hydration-app';

function render(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				BrnPopoverHydrationApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection(), provideClientHydration()] },
				context,
			),
		{ document: HYDRATION_DOCUMENT, url: '/' },
	);
}

describe('BrnPopover on the server', () => {
	it('renders closed popovers on an ng-container and on an element, with hydration data', async () => {
		const html = await render();
		expect(html).toContain('id="container-trigger"');
		expect(html).toContain('id="element-trigger"');
		expect(html).not.toContain('Opened from');
		expect(html).toContain('<script id="ng-state" type="application/json">');
	});

	it('keeps the page the hydration spec hydrates up to date', async () => {
		const body = /<body>([\s\S]*)<\/body>/.exec(await render())?.[1] ?? '';
		await expect(body).toMatchFileSnapshot('./__tests__/brn-popover-hydration.html');
	});
});
