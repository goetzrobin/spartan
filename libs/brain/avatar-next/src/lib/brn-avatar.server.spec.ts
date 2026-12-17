import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnAvatarHydrationApp, HYDRATION_DOCUMENT, HYDRATION_IMAGE } from './__tests__/brn-avatar-hydration-app';

function render(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				BrnAvatarHydrationApp,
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

describe('BrnAvatar on the server', () => {
	it('renders the image in the server HTML, hidden from assistive technology, with the fallback visible [av-27, av-45]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await render();
		const image = tag(html, 'cached-image');
		expect(image).toContain(`src="${HYDRATION_IMAGE}"`);
		expect(image).toContain('alt="Jane Doe"');
		expect(image).toContain('aria-hidden="true"');
		expect(image).toMatch(/style="[^"]*visibility: hidden;/);
		expect(image).not.toContain('data-starting-style');
		expect(tag(html, 'cached')).toContain('data-status="idle"');
		expect(tag(html, 'cached-fallback')).not.toContain('visibility');
	});

	it('renders a fallback that waits for its delay as hidden [ng-av-7]', async () => {
		const html = await render();
		expect(tag(html, 'delayed-fallback')).toMatch(/style="[^"]*visibility: hidden;/);
	});

	it('keeps the page the hydration spec hydrates up to date', async () => {
		const body = (/<body>([\s\S]*)<\/body>/.exec(await render())?.[1] ?? '').replace(/ ng-version="[^"]*"/, '');
		await expect(body).toMatchFileSnapshot('./__tests__/brn-avatar-hydration.html');
	});
});
