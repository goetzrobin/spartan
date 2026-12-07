import { type ApplicationRef, provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { userEvent } from 'vitest/browser';
import { BrnRootHydrationApp } from './__tests__/brn-root-hydration-app';

const ROOTS = ['popover-container', 'popover-span', 'dialog-container', 'dialog-span'];

async function serverRenderedPage(): Promise<ChildNode[]> {
	const response = await fetch(new URL('./__tests__/brn-root-hydration.html', import.meta.url));
	const template = document.createElement('template');
	template.innerHTML = await response.text();
	const nodes = [...template.content.childNodes];
	document.body.prepend(...nodes);
	return nodes;
}

describe('Popover and dialog roots hydrating server-rendered markup', () => {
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
		app = await bootstrapApplication(BrnRootHydrationApp, {
			providers: [provideZoneChangeDetection(), provideClientHydration()],
		});
		await app.whenStable();
	});

	afterEach(async () => {
		await userEvent.keyboard('{Escape}');
		app?.destroy();
		page.forEach((node) => node.remove());
		vi.restoreAllMocks();
	});

	it('reuses the server nodes without a hydration error', () => {
		expect(String(errors)).not.toContain('NG0500');
		expect(errors).toEqual([]);
		const served = page.find((node) => node.nodeName === 'BRN-ROOT-HYDRATION-APP') as HTMLElement;
		for (const root of ROOTS) {
			expect(served.querySelector(`#${root}-trigger`)).toBe(document.getElementById(`${root}-trigger`));
		}
	});

	it.each(ROOTS)('opens the %s root after hydration', async (root) => {
		await userEvent.click(document.getElementById(`${root}-trigger`) as HTMLElement);
		await app?.whenStable();
		await expect.poll(() => document.getElementById(`${root}-content`)).not.toBeNull();
		expect(errors).toEqual([]);
		expect(hydrationWarnings).toEqual([]);
	});
});
