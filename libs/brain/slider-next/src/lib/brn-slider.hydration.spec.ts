import { type ApplicationRef, provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { BrnSliderHydrationApp, HYDRATION_FORMAT, HYDRATION_VALUE } from './__tests__/brn-slider-hydration-app';

const EN_US = HYDRATION_VALUE.toLocaleString('en-US', HYDRATION_FORMAT);
const DE_DE = HYDRATION_VALUE.toLocaleString('de-DE', HYDRATION_FORMAT);

function mockRuntimeLocale(locale: string): void {
	const RealNumberFormat = Intl.NumberFormat;
	vi.spyOn(Intl, 'NumberFormat').mockImplementation(function numberFormat(
		locales?: Intl.LocalesArgument,
		options?: Intl.NumberFormatOptions,
	) {
		return new RealNumberFormat(locales ?? locale, options);
	} as never);
}

async function serverRenderedPage(): Promise<ChildNode[]> {
	const response = await fetch(new URL('./__tests__/brn-slider-hydration.html', import.meta.url));
	const template = document.createElement('template');
	template.innerHTML = await response.text();
	const nodes = [...template.content.childNodes];
	document.body.prepend(...nodes);
	return nodes;
}

function byId(id: string): HTMLElement {
	const element = document.getElementById(id);
	if (element === null) throw new Error(`no element with id ${id}`);
	return element;
}

function formattedInput(): HTMLInputElement {
	return byId('formatted-thumb').querySelector('input') as HTMLInputElement;
}

function runServedScripts(root: HTMLElement): void {
	for (const served of Array.from(root.querySelectorAll('script'))) {
		const script = document.createElement('script');
		script.textContent = served.textContent;
		served.replaceWith(script);
	}
}

describe('BrnSlider hydrating server-rendered markup', () => {
	let page: ChildNode[];
	let app: ApplicationRef | undefined;
	let errors: unknown[];

	beforeEach(async () => {
		errors = [];
		vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => errors.push(args));
		mockRuntimeLocale('de-DE');
		page = await serverRenderedPage();
	});

	afterEach(() => {
		app?.destroy();
		app = undefined;
		page.forEach((node) => node.remove());
		vi.restoreAllMocks();
	});

	async function hydrate(): Promise<void> {
		app = await bootstrapApplication(BrnSliderHydrationApp, {
			providers: [provideZoneChangeDetection(), provideClientHydration()],
		});
		await app.whenStable();
	}

	it('places the served thumbs before hydration [sld-209, sld-212]', () => {
		expect(getComputedStyle(byId('single-thumb')).left).toBe('30px');
		expect(getComputedStyle(byId('low')).left).toBe('30px');
		expect(getComputedStyle(byId('high')).left).toBe('40px');
	});

	it('places and shows a served edge-aligned thumb before hydration [ng-sld-17]', () => {
		const thumb = byId('edge-thumb');
		expect(getComputedStyle(thumb).visibility).toBe('hidden');
		runServedScripts(byId('edge'));
		expect(getComputedStyle(thumb).visibility).toBe('visible');
		expect(thumb.style.getPropertyValue('--position')).toBe('32%');
		expect(getComputedStyle(byId('edge-indicator')).visibility).toBe('visible');
		runServedScripts(byId('edge-range'));
		expect(byId('edge-high').style.getPropertyValue('--position')).toBe('41%');
		expect(byId('edge-range-indicator').style.getPropertyValue('--relative-size')).toBe('9%');
	});

	it('formats aria-valuetext with en-US until hydrated, then with the runtime locale [sld-167]', async () => {
		expect(formattedInput().getAttribute('aria-valuetext')).toBe(EN_US);
		await hydrate();
		await expect.poll(() => formattedInput().getAttribute('aria-valuetext')).toBe(DE_DE);
	});

	it('hydrates the value directly inside the root without a mismatch, then uses the runtime locale [sld-221]', async () => {
		const value = byId('formatted-value');
		expect(value.textContent).toBe(EN_US);
		await hydrate();
		await expect.poll(() => byId('formatted-value').textContent).toBe(DE_DE);
		expect(byId('formatted-value')).toBe(value);
		expect(String(errors)).not.toContain('NG0500');
		expect(errors).toEqual([]);
	});
});
