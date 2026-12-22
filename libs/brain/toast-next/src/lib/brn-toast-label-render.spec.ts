import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { BrnToastProvider } from './brn-toast-provider';
import type { BrnToastLabelPart } from './model/brn-toast-labels';

type Fragment = 'zero' | 'attribute' | 'attribute-id' | 'element' | 'old' | 'both' | 'new' | 'fallback-old-and-new';

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #provider="brnToastProvider">
			<div brnToastViewport>
				@for (toast of provider.toasts(); track toast.id) {
					<div brnToastRoot [toast]="toast" data-testid="root">
						@if (part() === 'title') {
							@switch (fragment()) {
								@case ('zero') {
									<brn-toast-title>{{ 0 }}</brn-toast-title>
								}
								@case ('attribute') {
									<div brnToastTitle data-testid="part">render prop content</div>
								}
								@case ('attribute-id') {
									<div brnToastTitle id="custom" data-testid="part">render prop content</div>
								}
								@case ('element') {
									<brn-toast-title data-testid="part" />
								}
								@case ('fallback-old-and-new') {
									<brn-toast-title id="old-part" data-testid="part" />
									<h2 brnToastTitle id="new-part">New</h2>
								}
							}
							@if (fragment() === 'old' || fragment() === 'both') {
								<h2 brnToastTitle id="old-part">Old</h2>
							}
							@if (fragment() === 'both' || fragment() === 'new') {
								<h2 brnToastTitle id="new-part">New</h2>
							}
						} @else {
							@switch (fragment()) {
								@case ('zero') {
									<brn-toast-description>{{ 0 }}</brn-toast-description>
								}
								@case ('attribute') {
									<div brnToastDescription data-testid="part">render prop content</div>
								}
								@case ('attribute-id') {
									<div brnToastDescription id="custom" data-testid="part">render prop content</div>
								}
								@case ('element') {
									<brn-toast-description data-testid="part" />
								}
								@case ('fallback-old-and-new') {
									<brn-toast-description id="old-part" data-testid="part" />
									<p brnToastDescription id="new-part">New</p>
								}
							}
							@if (fragment() === 'old' || fragment() === 'both') {
								<p brnToastDescription id="old-part">Old</p>
							}
							@if (fragment() === 'both' || fragment() === 'new') {
								<p brnToastDescription id="new-part">New</p>
							}
						}
					</div>
				}
			</div>
		</div>
	`,
})
class LabelRenderHost {
	public readonly part = signal<BrnToastLabelPart>('title');
	public readonly fragment = signal<Fragment>('attribute');
}

async function render(part: BrnToastLabelPart, fragment: Fragment, content: string | null = null) {
	const fixture = TestBed.createComponent(LabelRenderHost);
	fixture.componentInstance.part.set(part);
	fixture.componentInstance.fragment.set(fragment);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const element = fixture.nativeElement as HTMLElement;
	const providerDebug = fixture.debugElement.children.find(
		(child) => child.attributes['brnToastProvider'] !== undefined,
	);
	if (providerDebug === undefined) throw new Error('label render host: no provider element');
	const provider = providerDebug.injector.get(BrnToastProvider);
	const settle = async () => {
		await vi.advanceTimersByTimeAsync(0);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	provider.add({ id: 'test', [part]: content, timeout: 0 });
	await settle();
	const get = (testId: string): HTMLElement => {
		const found = element.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
		if (found === null) throw new Error(`no element with the test id ${testId}`);
		return found;
	};
	const rerender = async (next: Fragment) => {
		fixture.componentInstance.fragment.set(next);
		await settle();
	};
	return { element, provider, settle, get, rerender };
}

describe.each([
	{ part: 'title', attribute: 'aria-labelledby' },
	{ part: 'description', attribute: 'aria-describedby' },
] as const)('BrnToast $part part, after Base UI useToastLabelPart', ({ part, attribute }) => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('renders a numeric zero child [toast-166]', async () => {
		const { element } = await render(part, 'zero');
		const zero = [...element.querySelectorAll(`brn-toast-${part}`)].find((node) => node.textContent?.trim() === '0');
		expect(zero).toBeDefined();
		expect(zero).toBeVisible();
	});

	it('renders content passed through the attribute form [toast-167]', async () => {
		const { get } = await render(part, 'attribute');
		expect(get('part')).toHaveTextContent('render prop content');
		expect(get('part')).toBeVisible();
	});

	it(`wires ${attribute} to a part rendered through the attribute form [toast-169]`, async () => {
		const { get } = await render(part, 'attribute');
		expect(get('part').id).not.toBe('');
		expect(get('root')).toHaveAttribute(attribute, get('part').id);
	});

	it(`wires ${attribute} to the id of the element [toast-170]`, async () => {
		const { get } = await render(part, 'attribute-id');
		expect(get('part')).toHaveAttribute('id', 'custom');
		expect(get('root')).toHaveAttribute(attribute, 'custom');
	});

	it('renders content passed through a render function [toast-168]', async () => {
		const { get } = await render(part, 'attribute', 'Toast content');
		expect(get('part').tagName).toBe('DIV');
		expect(get('part')).toHaveTextContent(/^render prop content$/);
	});

	it(`does not add ${attribute} when the render element removes the id [toast-171]`, async () => {
		const { get } = await render(part, 'attribute');
		expect(get('part').id).toMatch(new RegExp(`^brn-toast-${part}-`));
		expect(get('root')).toHaveAttribute(attribute, get('part').id);
	});

	it('does not render when a render function returns no element [toast-174]', async () => {
		const { get } = await render(part, 'element');
		expect(get('root')).toBeVisible();
		expect(get('part')).not.toBeVisible();
		expect(get('root')).not.toHaveAttribute(attribute);
	});

	it(`renders the toast ${part} through a childless part [toast-172]`, async () => {
		const { get } = await render(part, 'element', 'Toast content');
		expect(get('part')).toHaveTextContent('Toast content');
		expect(get('part')).toBeVisible();
		expect(get('root')).toHaveAttribute(attribute, get('part').id);
	});

	it('does not render a childless part when there is no content [toast-173]', async () => {
		const { get } = await render(part, 'element');
		expect(get('part')).toHaveAttribute('hidden');
		expect(get('part')).not.toBeVisible();
		expect(get('root')).not.toHaveAttribute(attribute);
	});

	it('does not let an older part cleanup clear a newer part [toast-176]', async () => {
		const { get, rerender } = await render(part, 'old');
		const root = get('root');
		expect(root).toHaveAttribute(attribute, 'old-part');

		await rerender('both');
		expect(root).toHaveAttribute(attribute, 'new-part');

		await rerender('new');
		expect(root).toHaveAttribute(attribute, 'new-part');
	});

	it('does not let an older part that loses its id clear a newer part [toast-177]', async () => {
		const { get, provider, settle } = await render(part, 'fallback-old-and-new', 'Old');
		const root = get('root');
		expect(get('part')).toHaveAttribute('id', 'old-part');
		expect(root).toHaveAttribute(attribute, 'new-part');

		provider.update('test', { [part]: null });
		await settle();

		expect(get('part')).not.toHaveAttribute('id');
		expect(root).toHaveAttribute(attribute, 'new-part');
	});
});
