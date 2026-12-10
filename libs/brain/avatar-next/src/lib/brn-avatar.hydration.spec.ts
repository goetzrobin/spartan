import { type ApplicationRef, provideZoneChangeDetection, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { BrnAvatarHydrationApp, HYDRATION_IMAGE } from './__tests__/brn-avatar-hydration-app';
import { hidden } from './brn-avatar-testing.test';

async function serverRenderedPage(): Promise<ChildNode[]> {
	const response = await fetch(new URL('./__tests__/brn-avatar-hydration.html', import.meta.url));
	const template = document.createElement('template');
	template.innerHTML = await response.text();
	const nodes = [...document.importNode(template.content, true).childNodes];
	document.body.prepend(...nodes);
	return nodes;
}

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
	const element = document.getElementById(id);
	if (element === null) throw new Error(`no element with id ${id}`);
	return element as T;
}

describe.each([
	['zone', provideZoneChangeDetection()],
	['zoneless', provideZonelessChangeDetection()],
])('BrnAvatar hydrating server-rendered markup (%s)', (_name, changeDetection) => {
	let page: ChildNode[];
	let app: ApplicationRef | undefined;
	let errors: unknown[];
	let served: HTMLImageElement;

	beforeEach(async () => {
		errors = [];
		vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => errors.push(args));
		page = await serverRenderedPage();
		served = byId<HTMLImageElement>('cached-image');
		await vi.waitFor(() => {
			expect(served.complete).toBe(true);
		});
	});

	afterEach(() => {
		app?.destroy();
		page.forEach((node) => node.remove());
		vi.restoreAllMocks();
	});

	it('shows the fallback and hides the image until hydration [av-27]', () => {
		expect(served.getAttribute('src')).toBe(HYDRATION_IMAGE);
		expect(served.getAttribute('aria-hidden')).toBe('true');
		expect(hidden(served)).toBe(true);
		expect(hidden(byId('cached-fallback'))).toBe(false);
		expect(served.naturalWidth).toBeGreaterThan(0);
	});

	it('resolves an image that loaded before hydration as loaded, on the first render, without a fallback flash or an enter animation [av-27, av-44, av-45, ngav-20]', async () => {
		const constructed = vi.spyOn(window, 'Image');
		const started = bootstrapApplication(BrnAvatarHydrationApp, {
			providers: [changeDetection, provideClientHydration()],
		});
		app = await started;

		const image = byId<HTMLImageElement>('cached-image');
		expect(image).toBe(served);
		expect(byId('cached').getAttribute('data-status')).toBe('loaded');
		expect(image.hasAttribute('aria-hidden')).toBe(false);
		expect(image.hasAttribute('data-starting-style')).toBe(false);
		expect(image.hasAttribute('data-loading')).toBe(false);
		expect(hidden(image)).toBe(false);
		expect(hidden(byId('cached-fallback'))).toBe(true);
		expect(constructed).not.toHaveBeenCalled();
		expect(String(errors)).not.toContain('NG0500');
		expect(errors).toEqual([]);
	});

	it('keeps a delayed fallback hidden across hydration [ng-av-7]', async () => {
		app = await bootstrapApplication(BrnAvatarHydrationApp, {
			providers: [changeDetection, provideClientHydration()],
		});
		await app.whenStable();
		expect(hidden(byId('delayed-fallback'))).toBe(true);
	});
});
