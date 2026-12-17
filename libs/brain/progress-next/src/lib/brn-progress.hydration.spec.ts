import { type ApplicationRef, provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration, withIncrementalHydration } from '@angular/platform-browser';
import { BrnProgressHydrationApp, HYDRATION_FORMAT, HYDRATION_VALUE } from './__tests__/brn-progress-hydration-app';
import { mockRuntimeLocale } from './brn-progress-testing.test';

const EN_US = HYDRATION_VALUE.toLocaleString('en-US', HYDRATION_FORMAT);
const DE_DE = HYDRATION_VALUE.toLocaleString('de-DE', HYDRATION_FORMAT);
const SERVED = ['progress', 'progress-label', 'progress-value', 'progress-indicator', 'deferred-value', 'meter-value'];

async function serverRenderedPage(): Promise<ChildNode[]> {
	const response = await fetch(new URL('./__tests__/brn-progress-hydration.html', import.meta.url));
	const template = document.createElement('template');
	template.innerHTML = await response.text();
	const nodes = [...template.content.childNodes];
	document.body.prepend(...nodes);
	return nodes;
}

describe('BrnProgress and BrnMeter hydrating server-rendered markup', () => {
	let page: ChildNode[];
	let served: Map<string, HTMLElement>;
	let app: ApplicationRef | undefined;
	let errors: unknown[];
	let hydrationWarnings: string[];

	beforeEach(async () => {
		errors = [];
		hydrationWarnings = [];
		vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => errors.push(args));
		vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
			if (/hydration/i.test(String(args))) hydrationWarnings.push(String(args));
		});
		mockRuntimeLocale('de-DE');
		page = await serverRenderedPage();
		served = new Map(SERVED.map((id) => [id, document.getElementById(id) as HTMLElement]));
	});

	afterEach(() => {
		app?.destroy();
		page.forEach((node) => node.remove());
		vi.restoreAllMocks();
	});

	async function hydrate(): Promise<void> {
		app = await bootstrapApplication(BrnProgressHydrationApp, {
			providers: [provideZoneChangeDetection(), provideClientHydration(withIncrementalHydration())],
		});
		await app.whenStable();
	}

	it('formats with en-US until hydrated, then with the runtime locale [prg-25, mtr-25]', async () => {
		expect(served.get('progress')?.getAttribute('aria-valuetext')).toBe(EN_US);
		expect(document.getElementById('meter')?.getAttribute('aria-valuetext')).toBe(EN_US);

		await hydrate();
		expect(document.getElementById('progress')?.getAttribute('aria-valuetext')).toBe(DE_DE);
		expect(document.getElementById('meter')?.getAttribute('aria-valuetext')).toBe(DE_DE);
	});

	it('hydrates the value directly inside the root and inside a deferred block without a mismatch, then uses the runtime locale [prg-32, mtr-32]', async () => {
		for (const id of ['progress-value', 'deferred-value', 'meter-value']) {
			expect(served.get(id)?.textContent).toBe(EN_US);
		}

		await hydrate();
		await expect.poll(() => document.getElementById('deferred-value')?.textContent).toBe(DE_DE);
		expect(String(errors)).not.toContain('NG0500');
		expect(errors).toEqual([]);
		expect(hydrationWarnings).toEqual([]);
		for (const id of SERVED) expect(document.getElementById(id), id).toBe(served.get(id));
		for (const id of ['progress-value', 'meter-value']) expect(served.get(id)?.textContent).toBe(DE_DE);
		expect(document.getElementById('progress')?.getAttribute('aria-labelledby')).toBe('progress-label');
		expect(document.getElementById('progress-indicator')?.style.width).toBe('61.725%');
	});
});
