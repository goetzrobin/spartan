import { type ApplicationRef, provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { BrnAccordionHydrationApp } from './__tests__/brn-accordion-hydration-app';

function byTestId(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid ${id}`);
	return element;
}

async function serverRenderedPage(): Promise<ChildNode[]> {
	const response = await fetch(new URL('./__tests__/brn-accordion-hydration.html', import.meta.url));
	const template = document.createElement('template');
	template.innerHTML = await response.text();
	const nodes = [...template.content.childNodes];
	document.body.prepend(...nodes);
	return nodes;
}

describe('BrnAccordion hydrating server-rendered markup', () => {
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
	});

	afterEach(() => {
		app?.destroy();
		page.forEach((node) => node.remove());
		vi.restoreAllMocks();
	});

	it('preserves generated part associations during hydration [acc-21]', async () => {
		const served = { trigger: byTestId('trigger-1'), panel: byTestId('panel-1') };
		expect(served.trigger).toHaveAttribute('aria-controls', served.panel.id);
		expect(served.panel).toHaveAttribute('aria-labelledby', served.trigger.id);

		app = await bootstrapApplication(BrnAccordionHydrationApp, {
			providers: [provideZoneChangeDetection(), provideClientHydration()],
		});
		await app.whenStable();

		expect(errors).toEqual([]);
		expect(hydrationWarnings).toEqual([]);
		expect(byTestId('trigger-1')).toBe(served.trigger);
		expect(byTestId('panel-1')).toBe(served.panel);
		expect(served.trigger).toHaveAttribute('aria-controls', served.panel.id);
		expect(served.panel).toHaveAttribute('aria-labelledby', served.trigger.id);
		expect(served.panel).toHaveAttribute('data-open');
		expect(served.panel).not.toHaveAttribute('hidden');

		byTestId('trigger-2').click();
		await app.whenStable();
		expect(byTestId('panel-2')).toHaveAttribute('data-open');
		expect(byTestId('trigger-2')).toHaveAttribute('aria-controls', byTestId('panel-2').id);
		expect(served.panel).toHaveAttribute('data-closed');
	});
});
