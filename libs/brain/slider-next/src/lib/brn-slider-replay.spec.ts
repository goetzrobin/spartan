import { type ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import contract from '@angular/core/event-dispatch-contract.min.js?raw';
import { bootstrapApplication, provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { BrnSliderReplayApp } from './__tests__/brn-slider-replay-app';

function run(code: string): void {
	const script = document.createElement('script');
	script.textContent = code;
	document.head.append(script);
	script.remove();
}

async function servedPage(): Promise<ChildNode[]> {
	const response = await fetch(new URL('./__tests__/brn-slider-replay-hydration.html', import.meta.url));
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

describe('BrnSlider with a focus that came before hydration', () => {
	let page: ChildNode[];
	let app: ApplicationRef | undefined;

	beforeEach(async () => {
		page = await servedPage();
		run(contract);
		run('window.__jsaction_bootstrap(document.body, "ng", ["focusin", "focusout", "input"], ["focus", "blur"]);');
	});

	afterEach(() => {
		app?.destroy();
		app = undefined;
		page.forEach((node) => node.remove());
	});

	const marked = (name: string) => byId('replay-field').hasAttribute(name);

	function servedInput(): HTMLInputElement {
		const input = byId('replay-thumb').querySelector('input');
		if (input === null) throw new Error('the served thumb has no input');
		return input;
	}

	async function hydrate(): Promise<void> {
		const input = servedInput();
		app = await bootstrapApplication(BrnSliderReplayApp, {
			providers: [provideZonelessChangeDetection(), provideClientHydration(withEventReplay())],
		});
		await app.whenStable();
		expect(servedInput()).toBe(input);
	}

	it('focuses the field with the focus that is replayed, and touches it when the focus leaves', async () => {
		servedInput().focus();
		expect(servedInput()).toHaveFocus();
		await hydrate();
		await expect.poll(() => marked('data-focused')).toBe(true);
		expect(marked('data-touched')).toBe(false);
		servedInput().blur();
		await expect.poll(() => marked('data-touched')).toBe(true);
		expect(marked('data-focused')).toBe(false);
	});

	it('touches the field when the focus came and went before hydration', async () => {
		servedInput().focus();
		servedInput().blur();
		await hydrate();
		await expect.poll(() => marked('data-touched')).toBe(true);
		expect(marked('data-focused')).toBe(false);
	});
});
