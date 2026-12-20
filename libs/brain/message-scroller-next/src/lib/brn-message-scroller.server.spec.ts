import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnMessageScrollerHydrationApp, HYDRATION_DOCUMENT } from './__tests__/brn-message-scroller-hydration-app';

function render(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				BrnMessageScrollerHydrationApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection(), provideClientHydration()] },
				context,
			),
		{ document: HYDRATION_DOCUMENT, url: '/' },
	);
}

function tag(html: string, id: string): string {
	const found = new RegExp(`<[a-z]+[^>]*\\bid="${id}"[^>]*>`).exec(html)?.[0];
	if (found === undefined) throw new Error(`no element with id ${id} in the server HTML`);
	return found;
}

describe('BrnMessageScroller on the server', () => {
	it('emits data-pending-scroll on the server when opening at the end [msc-21]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await render();
		expect(tag(html, 'end-root')).toContain('data-pending-scroll=""');
		expect(tag(html, 'end-viewport')).toContain('data-pending-scroll=""');
	});

	it('emits data-pending-scroll on the server when opening at last-anchor [msc-22]', async () => {
		const html = await render();
		expect(tag(html, 'last-root')).toContain('data-pending-scroll=""');
	});

	it('does not emit data-pending-scroll on the server when opening at the start [msc-23]', async () => {
		const html = await render();
		expect(tag(html, 'start-root')).not.toContain('data-pending-scroll');
		expect(tag(html, 'start-viewport')).not.toContain('data-pending-scroll');
	});

	it('keeps the page the hydration spec hydrates up to date', async () => {
		const body = (/<body>([\s\S]*)<\/body>/.exec(await render())?.[1] ?? '').replace(/ ng-version="[^"]*"/, '');
		await expect(body).toMatchFileSnapshot('./__tests__/brn-message-scroller-hydration.html');
	});
});
