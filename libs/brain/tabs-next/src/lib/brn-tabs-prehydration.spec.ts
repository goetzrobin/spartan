import { type ApplicationRef, provideZoneChangeDetection, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { BrnTabsHydrationApp } from './__tests__/brn-tabs-hydration-app';
import { BRN_TABS_PREHYDRATION_ATTRIBUTE, BRN_TABS_PREHYDRATION_SCRIPT } from './brn-tabs-prehydration';

function wait(ms: number): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

function required<T extends Element>(root: ParentNode, selector: string): T {
	const element = root.querySelector<T>(selector);
	if (element === null) throw new Error(`no element matches ${selector}`);
	return element;
}

function width(indicator: HTMLElement): string {
	return getComputedStyle(indicator).getPropertyValue('--active-tab-width');
}

describe('BrnTabsIndicator pre-hydration script execution', () => {
	let host: HTMLDivElement | undefined;

	afterEach(() => {
		host?.remove();
		host = undefined;
	});

	function renderServerMarkup({
		hidden = false,
		activeTabStyle = 'width: 100px; height: 40px;',
	}: { hidden?: boolean; activeTabStyle?: string } = {}): {
		container: HTMLDivElement;
		tabsList: HTMLElement;
		activeTab: HTMLElement;
		indicator: HTMLElement;
	} {
		const container = document.createElement('div');
		host = container;
		if (hidden) container.style.display = 'none';
		container.innerHTML =
			'<div role="tablist" brntabslist="" style="width: 300px; height: 40px; position: relative;">' +
			`<button role="tab" data-active="" style="${activeTabStyle} padding: 0; border: 0;">One</button>` +
			'<button role="tab" style="width: 100px; height: 40px; padding: 0; border: 0;">Two</button>' +
			'<span role="presentation" brntabsindicator="" hidden=""></span>' +
			'</div>';
		document.body.append(container);

		const tabsList = required<HTMLElement>(container, '[role="tablist"]');
		const activeTab = required<HTMLElement>(container, '[data-active]');
		const indicator = required<HTMLElement>(container, 'span');

		const scriptElement = document.createElement('script');
		scriptElement.setAttribute(BRN_TABS_PREHYDRATION_ATTRIBUTE, '');
		scriptElement.textContent = BRN_TABS_PREHYDRATION_SCRIPT;
		indicator.after(scriptElement);

		return { container, tabsList, activeTab, indicator };
	}

	it('positions the indicator at once when the active tab is measurable [tab-28]', () => {
		const { activeTab, indicator } = renderServerMarkup({
			activeTabStyle: 'width: 100px; height: 40px; margin-left: 30px;',
		});

		expect(indicator).not.toHaveAttribute('hidden');
		expect(width(indicator)).toBe(`${activeTab.offsetWidth}px`);
		expect(indicator.style.getPropertyValue('--active-tab-left')).toBe('30px');
		expect(indicator.style.getPropertyValue('--active-tab-right')).toBe('170px');
		expect(indicator.style.getPropertyValue('--active-tab-top')).toBe('0px');
		expect(indicator.style.getPropertyValue('--active-tab-bottom')).toBe('0px');
		expect(indicator.style.getPropertyValue('--active-tab-height')).toBe('40px');
	});

	it('positions the indicator once a hidden streamed segment becomes visible [tab-28]', async () => {
		const { container, activeTab, indicator } = renderServerMarkup({ hidden: true });

		expect(indicator).toHaveAttribute('hidden');
		container.style.display = '';

		await vi.waitFor(() => {
			expect(indicator).not.toHaveAttribute('hidden');
		});
		expect(width(indicator)).toBe(`${activeTab.offsetWidth}px`);
		expect(width(indicator)).toBe('100px');
	});

	it('does not resurrect the indicator when the captured tab is no longer active [tab-29]', async () => {
		const { container, activeTab, indicator } = renderServerMarkup({ hidden: true });

		activeTab.removeAttribute('data-active');
		container.style.display = '';

		await wait(100);
		expect(indicator).toHaveAttribute('hidden');
	});

	it('stops once hydration has revealed the indicator [tab-30]', async () => {
		const { container, tabsList, indicator } = renderServerMarkup({ hidden: true });

		indicator.removeAttribute('hidden');
		indicator.style.setProperty('--active-tab-width', '55px');
		container.style.display = '';

		await wait(100);
		expect(width(indicator)).toBe('55px');

		tabsList.style.width = '500px';
		await wait(100);
		expect(width(indicator)).toBe('55px');
	});

	it('keeps observing until the active tab is fully measurable [tab-31]', async () => {
		const { activeTab, indicator } = renderServerMarkup({
			activeTabStyle: 'width: 100px; height: 0; overflow: hidden;',
		});

		await wait(100);
		expect(indicator).toHaveAttribute('hidden');

		activeTab.style.height = '40px';

		await vi.waitFor(() => {
			expect(indicator).not.toHaveAttribute('hidden');
		});
		expect(indicator.style.getPropertyValue('--active-tab-height')).toBe('40px');
	});
});

async function serverRenderedPage(): Promise<ChildNode[]> {
	const response = await fetch(new URL('./__tests__/brn-tabs-hydration.html', import.meta.url));
	const template = document.createElement('template');
	template.innerHTML = await response.text();
	const nodes = [...document.importNode(template.content, true).childNodes];
	document.body.prepend(...nodes);
	return nodes;
}

function runAsParsed(inert: HTMLScriptElement): HTMLScriptElement {
	const live = document.createElement('script');
	for (const attribute of Array.from(inert.attributes)) live.setAttribute(attribute.name, attribute.value);
	live.textContent = inert.textContent;
	inert.replaceWith(live);
	return live;
}

describe.each([
	['zone', provideZoneChangeDetection()],
	['zoneless', provideZonelessChangeDetection()],
])('BrnTabsIndicator hydrating server-rendered markup (%s)', (_name, changeDetection) => {
	let page: ChildNode[] = [];
	let app: ApplicationRef | undefined;
	let errors: unknown[] = [];

	beforeEach(async () => {
		errors = [];
		vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => errors.push(args));
		page = await serverRenderedPage();
	});

	afterEach(() => {
		app?.destroy();
		app = undefined;
		for (const node of page) node.remove();
		vi.restoreAllMocks();
	});

	it('keeps the script until hydration reaches the indicator and removes it then [tab-27]', async () => {
		const indicator = required<HTMLElement>(document, '#indicator');
		const after = required<HTMLElement>(document, '#after');
		const tab = required<HTMLElement>(document, '#tab-one');
		const script = runAsParsed(required<HTMLScriptElement>(document, `script[${BRN_TABS_PREHYDRATION_ATTRIBUTE}]`));

		expect(indicator.nextElementSibling).toBe(script);
		expect(script.textContent).toBe(BRN_TABS_PREHYDRATION_SCRIPT);
		expect(indicator).not.toHaveAttribute('hidden');
		expect(width(indicator)).toBe('100px');
		expect(indicator.style.getPropertyValue('--active-tab-left')).toBe('100px');

		const created = vi.spyOn(document, 'createElement');
		app = await bootstrapApplication(BrnTabsHydrationApp, {
			providers: [changeDetection, provideClientHydration()],
		});

		expect(script.isConnected).toBe(false);
		expect(document.querySelector(`script[${BRN_TABS_PREHYDRATION_ATTRIBUTE}]`)).toBe(null);
		expect(created.mock.calls.filter(([name]) => name.toLowerCase() === 'script')).toEqual([]);
		expect(document.getElementById('indicator')).toBe(indicator);
		expect(document.getElementById('after')).toBe(after);
		expect(document.getElementById('tab-one')).toBe(tab);
		expect(indicator.nextElementSibling).toBe(after);
		expect(String(errors)).not.toContain('NG0500');
		expect(errors).toEqual([]);

		await app.whenStable();
		expect(indicator).not.toHaveAttribute('hidden');
		expect(width(indicator)).toBe('100px');
		expect(indicator.style.getPropertyValue('--active-tab-left')).toBe('100px');
		expect(document.querySelector(`script[${BRN_TABS_PREHYDRATION_ATTRIBUTE}]`)).toBe(null);
	});
});
