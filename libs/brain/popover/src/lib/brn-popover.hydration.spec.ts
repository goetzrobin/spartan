import { type ApplicationRef, provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { userEvent } from 'vitest/browser';
import { BrnPopoverHydrationApp } from './__tests__/brn-popover-hydration-app';

async function serverRenderedPage(): Promise<ChildNode[]> {
	const response = await fetch(new URL('./__tests__/brn-popover-hydration.html', import.meta.url));
	const template = document.createElement('template');
	template.innerHTML = await response.text();
	const nodes = [...template.content.childNodes];
	document.body.prepend(...nodes);
	return nodes;
}

describe('BrnPopover hydrating server-rendered markup', () => {
	let page: ChildNode[];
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
		page = await serverRenderedPage();
		app = await bootstrapApplication(BrnPopoverHydrationApp, {
			providers: [provideZoneChangeDetection(), provideClientHydration()],
		});
		await app.whenStable();
	});

	afterEach(() => {
		app?.destroy();
		page.forEach((node) => node.remove());
		document.querySelectorAll('.cdk-overlay-container').forEach((element) => element.remove());
		vi.restoreAllMocks();
	});

	it('reuses the server nodes without a hydration error', () => {
		expect(String(errors)).not.toContain('NG0500');
		expect(errors).toEqual([]);
		const served = page.find((node) => node.nodeName === 'BRN-POPOVER-HYDRATION-APP') as HTMLElement;
		expect(served.querySelector('#container-trigger')).toBe(document.getElementById('container-trigger'));
	});

	it.each(['container', 'element'])('opens the popover whose root is on an %s', async (form) => {
		await userEvent.click(document.getElementById(`${form}-trigger`) as HTMLElement);
		await app?.whenStable();
		await expect.poll(() => document.getElementById(`${form}-content`)).not.toBeNull();
		expect(errors).toEqual([]);
		expect(hydrationWarnings).toEqual([]);
	});
});
