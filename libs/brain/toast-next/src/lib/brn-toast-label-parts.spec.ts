import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { BrnToastProvider } from './brn-toast-provider';

type LabelMode = 'fallback' | 'explicit' | 'none' | 'restored';

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #provider="brnToastProvider">
			<div brnToastViewport>
				@for (toast of provider.toasts(); track toast.id) {
					<div brnToastRoot [toast]="toast" data-testid="root">
						@if (mode() !== 'none') {
							<h2 brnToastTitle data-testid="title">
								{{ mode() === 'explicit' ? 'Explicit title' : toast.content.title }}
							</h2>
							<p brnToastDescription data-testid="description">
								{{ mode() === 'explicit' ? 'Explicit description' : toast.content.description }}
							</p>
						}
						@if (content() !== null) {
							<h2 brnToastTitle data-testid="title-part">{{ content() }}</h2>
							<p brnToastDescription data-testid="description-part">{{ content() }}</p>
						}
					</div>
				}
			</div>
		</div>
	`,
})
class LabelPartsHost {
	public readonly mode = signal<LabelMode>('fallback');
	public readonly content = signal<string | null>(null);
}

async function render(setup: (host: LabelPartsHost) => void) {
	const fixture = TestBed.createComponent(LabelPartsHost);
	setup(fixture.componentInstance);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const element = fixture.nativeElement as HTMLElement;
	const providerDebug = fixture.debugElement.children.find(
		(child) => child.attributes['brnToastProvider'] !== undefined,
	);
	if (providerDebug === undefined) throw new Error('label parts host: no provider element');
	const provider = providerDebug.injector.get(BrnToastProvider);
	const settle = async () => {
		await vi.advanceTimersByTimeAsync(0);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	const get = (testId: string): HTMLElement => {
		const found = element.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
		if (found === null) throw new Error(`no element with the test id ${testId}`);
		return found;
	};
	const query = (text: string) =>
		[...element.querySelectorAll('h2, p')].find((node) => node.textContent?.trim() === text);
	return { host: fixture.componentInstance, provider, settle, get, query };
}

describe('BrnToast label parts', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('keeps dynamic title and description ids synchronized with mounted label parts [toast-50]', async () => {
		const { host, provider, settle, get } = await render(() => undefined);
		provider.add({ id: 'test', title: 'Toast title', description: 'Toast description', timeout: 0 });
		await settle();
		const root = get('root');

		expect(root).toHaveAttribute('aria-labelledby', get('title').id);
		expect(root).toHaveAttribute('aria-describedby', get('description').id);

		host.mode.set('explicit');
		await settle();
		expect(root).toHaveAttribute('aria-labelledby', get('title').id);
		expect(root).toHaveAttribute('aria-describedby', get('description').id);
		expect(get('title')).toHaveTextContent('Explicit title');
		expect(get('description')).toHaveTextContent('Explicit description');

		host.mode.set('none');
		await settle();
		expect(root).not.toHaveAttribute('aria-labelledby');
		expect(root).not.toHaveAttribute('aria-describedby');

		host.mode.set('restored');
		await settle();
		expect(root).toHaveAttribute('aria-labelledby', get('title').id);
		expect(root).toHaveAttribute('aria-describedby', get('description').id);
		expect(get('title')).toHaveTextContent('Toast title');
		expect(get('description')).toHaveTextContent('Toast description');
	});

	it.each([
		['title-part', 'aria-labelledby'],
		['description-part', 'aria-describedby'],
	] as const)('clears %s %s from the root when the content is removed [toast-175]', async (part, attribute) => {
		const { host, provider, settle, get, query } = await render((setup) => {
			setup.mode.set('none');
			setup.content.set('Toast content');
		});
		provider.add({ id: 'test', timeout: 0 });
		await settle();
		const root = get('root');
		expect(root).toHaveAttribute(attribute, get(part).id);

		host.content.set(null);
		await settle();

		expect(query('Toast content')).toBe(undefined);
		expect(root).not.toHaveAttribute(attribute);
	});
});
