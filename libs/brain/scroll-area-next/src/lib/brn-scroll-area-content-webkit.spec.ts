import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { server } from 'vitest/browser';
import { BrnScrollAreaImports } from '../index';
import { byTestId, settle, waitFor } from './brn-scroll-area-testing.test';

const OVERFLOW_Y_START = '--scroll-area-overflow-y-start';

@Component({
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnScrollArea style="width: 100px; height: 100px">
			<div brnScrollAreaViewport data-testid="viewport" style="width: 100%; height: 100%">
				<div data-testid="sibling"></div>
				@if (element() === 'div') {
					<div brnScrollAreaContent [class]="contentClass()" [style]="contentStyle()">
						<div data-testid="descendant" style="height: 1000px"></div>
					</div>
				} @else {
					<section brnScrollAreaContent [class]="contentClass()" [style]="contentStyle()">
						<div data-testid="descendant" style="height: 1000px"></div>
					</section>
				}
			</div>
		</div>
	`,
})
class ContentArea {
	public readonly element = signal<'div' | 'section'>('div');
	public readonly contentClass = signal('');
	public readonly contentStyle = signal<Record<string, string>>({});
}

function overflowYStart(testId: string): string {
	return getComputedStyle(byTestId(testId)).getPropertyValue(OVERFLOW_Y_START);
}

describe.skipIf(server.browser !== 'webkit')('BrnScrollAreaContent overflow CSS variables in WebKit', () => {
	const added: Element[] = [];

	afterEach(() => {
		for (const element of added.splice(0)) element.remove();
	});

	async function render(setup: (area: ContentArea) => void = () => undefined) {
		const fixture = TestBed.createComponent(ContentArea);
		setup(fixture.componentInstance);
		await settle(fixture);
		return { fixture, area: fixture.componentInstance };
	}

	async function scrollTo(fixture: Awaited<ReturnType<typeof render>>['fixture'], scrollTop: number) {
		const viewport = byTestId('viewport');
		viewport.scrollTop = scrollTop;
		viewport.dispatchEvent(new Event('scroll'));
		await waitFor(fixture, () => expect(viewport.style.getPropertyValue(OVERFLOW_Y_START)).toBe(`${scrollTop}px`));
	}

	it('keeps the viewport overflow CSS variables out of the content subtree [sa-4]', async () => {
		const { fixture } = await render();
		await scrollTo(fixture, 50);

		expect(overflowYStart('sibling')).toBe('50px');
		expect(overflowYStart('descendant')).toBe('');
	});

	it('keeps a mask fade with var() fallbacks in nested viewports before hydration [sa-5]', async () => {
		const response = await fetch(new URL('./__tests__/brn-scroll-area-nested-mask-hydration.html', import.meta.url));
		const template = document.createElement('template');
		template.innerHTML = await response.text();
		const page = [...template.content.childNodes];
		added.push(...page.filter((node): node is Element => node instanceof Element));
		document.body.prepend(...page);

		const endFadeOnly =
			'linear-gradient(rgba(0, 0, 0, 0) 0px, rgb(0, 0, 0) 0px, ' +
			'rgb(0, 0, 0) calc(100% - 40px), rgba(0, 0, 0, 0) 100%)';

		expect(getComputedStyle(byTestId('outer')).maskImage).toBe(endFadeOnly);
		expect(getComputedStyle(byTestId('inner')).maskImage).toBe(endFadeOnly);
	});

	it('lets a stylesheet opt the content back in [sa-6]', async () => {
		const style = document.createElement('style');
		style.textContent = `.opt-in{${OVERFLOW_Y_START}:inherit}`;
		document.head.append(style);
		added.push(style);
		const { fixture } = await render((area) => area.contentClass.set('opt-in'));
		await scrollTo(fixture, 50);

		expect(overflowYStart('descendant')).toBe('50px');
	});

	it('follows an inline opt-in as it is added and removed [sa-7]', async () => {
		const { fixture, area } = await render();
		await scrollTo(fixture, 50);

		expect(overflowYStart('descendant')).toBe('');

		area.contentStyle.set({ [OVERFLOW_Y_START]: 'inherit' });
		await settle(fixture);

		expect(overflowYStart('descendant')).toBe('50px');

		area.contentStyle.set({});
		await settle(fixture);
		await scrollTo(fixture, 75);

		expect(overflowYStart('sibling')).toBe('75px');
		expect(overflowYStart('descendant')).toBe('');
	});

	it('keeps the reset when the rendered element changes [sa-8]', async () => {
		const { fixture, area } = await render();
		await scrollTo(fixture, 50);

		expect(overflowYStart('descendant')).toBe('');

		area.element.set('section');
		await settle(fixture);
		await scrollTo(fixture, 75);

		expect(byTestId('descendant').parentElement?.tagName).toBe('SECTION');
		expect(overflowYStart('sibling')).toBe('75px');
		expect(overflowYStart('descendant')).toBe('');
	});
});
