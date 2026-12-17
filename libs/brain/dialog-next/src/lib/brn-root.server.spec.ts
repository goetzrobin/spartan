import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnRootHydrationApp, HYDRATION_DOCUMENT } from './__tests__/brn-root-hydration-app';

function render(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				BrnRootHydrationApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection(), provideClientHydration()] },
				context,
			),
		{ document: HYDRATION_DOCUMENT, url: '/' },
	);
}

function withStableTemplateIds(body: string): string {
	const ids = new Map<string, string>();
	return body.replace(/"t\d+"/g, (id) => ids.get(id) ?? ids.set(id, `"t${ids.size}"`).get(id) ?? id);
}

describe('Popover and dialog roots on the server', () => {
	it('renders closed roots on an ng-container and on a span, with hydration data', async () => {
		const html = await render();
		for (const id of ['popover-container', 'popover-span', 'dialog-container', 'dialog-span']) {
			expect(html).toContain(`id="${id}-trigger"`);
		}
		expect(html).not.toContain('opened<');
		expect(html).toContain('<script id="ng-state" type="application/json">');
	});

	it('keeps the page the hydration spec hydrates up to date', async () => {
		const body = (/<body>([\s\S]*)<\/body>/.exec(await render())?.[1] ?? '').replace(/ ng-version="[^"]*"/, '');
		await expect(withStableTemplateIds(body)).toMatchFileSnapshot('./__tests__/brn-root-hydration.html');
	});
});
