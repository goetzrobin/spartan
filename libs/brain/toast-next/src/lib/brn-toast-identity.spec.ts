import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { BrnToastProvider } from './brn-toast-provider';
import type { BrnToastEntry } from './model/brn-toast-model';

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #provider="brnToastProvider">
			<div brnToastViewport>
				@for (toast of provider.toasts(); track toast.id) {
					<div brnToastRoot [toast]="recreate(toast)" [attr.data-testid]="'toast-' + toast.id">
						<h2 brnToastTitle>{{ toast.content.title }}</h2>
						<p brnToastDescription>{{ toast.content.description }}</p>
						<button brnToastClose [attr.data-testid]="'close-' + toast.id">Close</button>
					</div>
				}
			</div>
		</div>
	`,
})
class RecreatedObjectsHost {
	protected recreate(toast: BrnToastEntry<unknown>): BrnToastEntry<unknown> {
		return { ...toast, content: { ...toast.content } };
	}
}

async function render() {
	const fixture = TestBed.createComponent(RecreatedObjectsHost);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const element = fixture.nativeElement as HTMLElement;
	const providerDebug = fixture.debugElement.children.find(
		(child) => child.attributes['brnToastProvider'] !== undefined,
	);
	if (providerDebug === undefined) throw new Error('identity host: no provider element');
	const provider = providerDebug.injector.get(BrnToastProvider);
	const settle = async (ms = 0) => {
		await vi.advanceTimersByTimeAsync(ms);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	const toasts = () => [...element.querySelectorAll<HTMLElement>('[data-testid^="toast-"]')];
	const byTestId = (testId: string) => element.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
	return { provider, settle, toasts, byTestId };
}

describe('BrnToast with recreated toast objects', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('works correctly when toast objects are recreated (not referentially equal) [toast-86]', async () => {
		const { provider, settle, byTestId } = await render();
		provider.add({ id: 'test-toast', title: 'Test Title', description: 'Test Description' });
		await settle();

		const toast = byTestId('toast-test-toast');
		expect(toast).not.toBe(null);
		expect(toast?.style.getPropertyValue('--toast-index')).toBe('0');

		byTestId('close-test-toast')?.click();
		await settle(20);

		expect(byTestId('toast-test-toast')).toBe(null);
	});

	it('correctly calculates indices for multiple toasts with recreated objects [toast-87]', async () => {
		const { provider, settle, toasts } = await render();
		provider.add({ title: 'Toast 1' });
		provider.add({ title: 'Toast 2' });
		provider.add({ title: 'Toast 3' });
		await settle();

		expect(toasts()).toHaveLength(3);
		const indexes = toasts().map((toast) => Number.parseInt(toast.style.getPropertyValue('--toast-index'), 10));
		expect(indexes.every((index) => index >= 0)).toBe(true);
		expect(indexes).toEqual([0, 1, 2]);
	});
});
