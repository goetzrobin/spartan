import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import {
	BrnSliderHydrationApp,
	HYDRATION_DOCUMENT,
	HYDRATION_FORMAT,
	HYDRATION_VALUE,
} from './__tests__/brn-slider-hydration-app';
import { BrnSliderReplayApp, REPLAY_DOCUMENT } from './__tests__/brn-slider-replay-app';

const EN_US = HYDRATION_VALUE.toLocaleString('en-US', HYDRATION_FORMAT);
const DE_DE = HYDRATION_VALUE.toLocaleString('de-DE', HYDRATION_FORMAT);

function renderOnServer(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				BrnSliderHydrationApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection(), provideClientHydration()] },
				context,
			),
		{ document: HYDRATION_DOCUMENT, url: '/' },
	);
}

function mockRuntimeLocale(locale: string): void {
	const RealNumberFormat = Intl.NumberFormat;
	vi.spyOn(Intl, 'NumberFormat').mockImplementation(function numberFormat(
		locales?: Intl.LocalesArgument,
		options?: Intl.NumberFormatOptions,
	) {
		return new RealNumberFormat(locales ?? locale, options);
	} as never);
}

function thumbTag(html: string, id: string): string {
	return new RegExp(`<div[^>]*id="${id}"[^>]*>`).exec(html)?.[0] ?? '';
}

function rootOf(html: string, id: string): string {
	const start = html.indexOf(`id="${id}"`);
	const next = html.indexOf('brnsliderroot', start + 1);
	return html.slice(start, next === -1 ? undefined : next);
}

function withStableTemplateIds(body: string): string {
	const ids = new Map<string, string>();
	return body.replace(/"t\d+"/g, (id) => ids.get(id) ?? ids.set(id, `"t${ids.size}"`).get(id) ?? id);
}

describe('BrnSlider on the server', () => {
	afterEach(() => vi.restoreAllMocks());

	it('single thumb on the server [sld-209]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(thumbTag(html, 'single-thumb')).toContain('inset-inline-start: 30%');
		expect(html).toMatch(/<input[^>]*type="range"[^>]*value="30"[^>]*aria-valuenow="30"/);
	});

	it('multiple thumbs on the server [sld-212]', async () => {
		const html = await renderOnServer();
		expect(thumbTag(html, 'low')).toContain('inset-inline-start: 30%');
		expect(thumbTag(html, 'high')).toContain('inset-inline-start: 40%');
	});

	it('renders the inline pre-hydration script for edge-aligned thumbs [sld-210]', async () => {
		const html = await renderOnServer();
		expect(rootOf(html, 'edge')).toContain('<script>');
		expect(rootOf(html, 'single')).not.toContain('<script>');
	});

	it('renders a single pre-hydration script with the last thumb [sld-211]', async () => {
		const range = rootOf(await renderOnServer(), 'edge-range');
		expect(range.match(/<script>/g)).toHaveLength(1);
		const last = range.slice(range.indexOf('id="edge-high"'));
		expect(last).toContain('<script>');
		expect(range.slice(0, range.indexOf('id="edge-high"'))).not.toContain('<script>');
	});

	it('formats aria-valuetext and the value with en-US on the server [sld-167, sld-221]', async () => {
		expect(EN_US).not.toBe(DE_DE);
		mockRuntimeLocale('de-DE');
		const html = await renderOnServer();
		expect(thumbTag(html, 'formatted-thumb')).not.toBe('');
		expect(html).toMatch(new RegExp(`<input[^>]*value="${HYDRATION_VALUE}"[^>]*aria-valuetext="${EN_US}"`));
		expect(html).toMatch(new RegExp(`<output[^>]*id="formatted-value"[^>]*>${EN_US}<`));
		expect(html).not.toContain(DE_DE);
	});

	it('keeps the page the hydration spec hydrates up to date', async () => {
		const body = (/<body>([\s\S]*)<\/body>/.exec(await renderOnServer())?.[1] ?? '').replace(/ ng-version="[^"]*"/, '');
		await expect(withStableTemplateIds(body)).toMatchFileSnapshot('./__tests__/brn-slider-hydration.html');
	});

	it('keeps the page the replay spec hydrates up to date', async () => {
		const html = await renderApplication(
			(context) =>
				bootstrapApplication(
					BrnSliderReplayApp,
					{
						providers: [
							provideServerRendering(),
							provideZonelessChangeDetection(),
							provideClientHydration(withEventReplay()),
						],
					},
					context,
				),
			{ document: REPLAY_DOCUMENT, url: '/' },
		);
		const body = (/<body>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '').replace(/ ng-version="[^"]*"/, '');
		await expect(withStableTemplateIds(body)).toMatchFileSnapshot('./__tests__/brn-slider-replay-hydration.html');
	});
});
