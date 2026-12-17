import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration, withIncrementalHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import {
	BrnProgressHydrationApp,
	HYDRATION_DOCUMENT,
	HYDRATION_FORMAT,
	HYDRATION_VALUE,
} from './__tests__/brn-progress-hydration-app';

const EN_US = HYDRATION_VALUE.toLocaleString('en-US', HYDRATION_FORMAT);
const DE_DE = HYDRATION_VALUE.toLocaleString('de-DE', HYDRATION_FORMAT);

function render(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				BrnProgressHydrationApp,
				{
					providers: [
						provideServerRendering(),
						provideZonelessChangeDetection(),
						provideClientHydration(withIncrementalHydration()),
					],
				},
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

function withStableTemplateIds(body: string): string {
	const ids = new Map<string, string>();
	return body.replace(/"t\d+"/g, (id) => ids.get(id) ?? ids.set(id, `"t${ids.size}"`).get(id) ?? id);
}

describe('BrnProgress and BrnMeter on the server', () => {
	afterEach(() => vi.restoreAllMocks());

	it('formats with en-US until hydrated, then with the runtime locale [prg-25, mtr-25]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		expect(EN_US).not.toBe(DE_DE);
		mockRuntimeLocale('de-DE');
		const html = await render();

		expect(html).toMatch(new RegExp(`<brn-progress[^>]*id="progress"[^>]*aria-valuetext="${EN_US}"`));
		expect(html).toMatch(new RegExp(`<brn-meter[^>]*id="meter"[^>]*aria-valuetext="${EN_US}"`));
		expect(html).not.toContain(DE_DE);
	});

	it('hydrates the value directly inside the root and inside a deferred block without a mismatch, then uses the runtime locale [prg-32, mtr-32]', async () => {
		mockRuntimeLocale('de-DE');
		const html = await render();

		expect(html).toMatch(new RegExp(`<brn-progress-value[^>]*id="progress-value"[^>]*>${EN_US}<`));
		expect(html).toMatch(new RegExp(`<brn-progress-value[^>]*id="deferred-value"[^>]*>${EN_US}<`));
		expect(html).toMatch(new RegExp(`<brn-meter-value[^>]*id="meter-value"[^>]*>${EN_US}<`));
		expect(html).toContain('<script id="ng-state" type="application/json">');
	});

	it('renders the range, the label association and the indicator width', async () => {
		const html = await render();

		expect(html).toMatch(/<brn-progress[^>]*id="progress"[^>]*aria-valuenow="1234.5"/);
		expect(html).toMatch(/<brn-progress[^>]*id="progress"[^>]*aria-labelledby="progress-label"/);
		expect(html).toMatch(/<brn-meter[^>]*id="meter"[^>]*aria-labelledby="meter-label"/);
		expect(html).toMatch(/<brn-progress-indicator[^>]*id="progress-indicator"[^>]*style="[^"]*width: 61.725%;/);
		expect(html).toMatch(/<brn-meter-indicator[^>]*id="meter-indicator"[^>]*style="[^"]*width: 61.725%;/);
	});

	it('keeps the page the hydration spec hydrates up to date', async () => {
		const body = (/<body>([\s\S]*)<\/body>/.exec(await render())?.[1] ?? '').replace(/ ng-version="[^"]*"/, '');
		await expect(withStableTemplateIds(body)).toMatchFileSnapshot('./__tests__/brn-progress-hydration.html');
	});
});
