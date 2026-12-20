import { type ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { BrnMessageScrollerHydrationApp } from './__tests__/brn-message-scroller-hydration-app';
import { settle } from './brn-message-scroller-testing.test';

async function serverRenderedPage(): Promise<ChildNode[]> {
	const response = await fetch(new URL('./__tests__/brn-message-scroller-hydration.html', import.meta.url));
	const template = document.createElement('template');
	template.innerHTML = await response.text();
	const nodes = [...document.importNode(template.content, true).childNodes];
	document.body.prepend(...nodes);
	return nodes;
}

function byId(id: string): HTMLElement {
	const element = document.getElementById(id);
	if (element === null) throw new Error(`no element with id ${id}`);
	return element;
}

async function hydrate(): Promise<ApplicationRef> {
	const app = await bootstrapApplication(BrnMessageScrollerHydrationApp, {
		providers: [provideZonelessChangeDetection(), provideClientHydration()],
	});
	await settle({ detectChanges: () => app.tick(), fixture: { whenStable: () => app.whenStable() } });
	return app;
}

describe('BrnMessageScroller hydrating server-rendered markup', () => {
	const held: { page: ChildNode[]; app: ApplicationRef | null; errors: unknown[] } = {
		page: [],
		app: null,
		errors: [],
	};

	beforeEach(async () => {
		held.errors = [];
		vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => held.errors.push(args));
		held.page = await serverRenderedPage();
	});

	afterEach(() => {
		held.app?.destroy();
		held.app = null;
		held.page.forEach((node) => node.remove());
		vi.restoreAllMocks();
	});

	it('clears data-pending-scroll on hydration without errors [msc-25]', async () => {
		expect(byId('end-root').hasAttribute('data-pending-scroll')).toBe(true);
		expect(byId('end-viewport').hasAttribute('data-pending-scroll')).toBe(true);

		held.app = await hydrate();

		expect(byId('end-root').hasAttribute('data-pending-scroll')).toBe(false);
		expect(byId('end-viewport').hasAttribute('data-pending-scroll')).toBe(false);
		expect(held.errors).toEqual([]);
	});

	it('converges after a pre-hydration script removes data-pending-scroll [msc-26]', async () => {
		const viewport = byId('end-viewport');
		expect(byId('end-root').hasAttribute('data-pending-scroll')).toBe(true);
		expect(viewport.hasAttribute('data-pending-scroll')).toBe(true);
		viewport.removeAttribute('data-pending-scroll');

		held.app = await hydrate();

		expect(held.errors).toEqual([]);
		expect(byId('end-root').hasAttribute('data-pending-scroll')).toBe(false);
		expect(byId('end-viewport').hasAttribute('data-pending-scroll')).toBe(false);
		expect(document.body.contains(viewport)).toBe(true);
		expect(byId('end-viewport')).toBe(viewport);
	});
});
