import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { brnCreateToastManager } from './brn-toast-manager';

const destroyed: string[] = [];

@Component({
	selector: 'brn-toast-probe',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '{{ label() }}',
})
class ToastProbe {
	public readonly label = input.required<string>();

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			destroyed.push(this.label());
		});
	}
}

@Component({
	imports: [BrnToastImports, ToastProbe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<div brnToastProvider #provider="brnToastProvider" [toastManager]="manager">
				<div brnToastViewport>
					@for (toast of provider.toasts(); track toast.id) {
						<div brnToastRoot [toast]="toast" data-testid="root" [attr.data-update-key]="toast.updateKey">
							<h2 brnToastTitle data-testid="title">{{ toast.content.title }}</h2>
							<brn-toast-probe [label]="toast.content.title ?? ''" />
						</div>
					}
				</div>
			</div>
		}
	`,
})
class LifecycleHost {
	public readonly shown = signal(true);
	public readonly manager = brnCreateToastManager();
}

async function render() {
	destroyed.length = 0;
	const fixture = TestBed.createComponent(LifecycleHost);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const element = fixture.nativeElement as HTMLElement;
	const settle = async (ms = 0) => {
		await vi.advanceTimersByTimeAsync(ms);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	const roots = () => [...element.querySelectorAll<HTMLElement>('[data-testid="root"]')];
	return { fixture, host: fixture.componentInstance, settle, roots };
}

function pendingAnimation(element: HTMLElement): Animation {
	return element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100_000 });
}

describe('BrnToast lifecycle, after the ng-primitives toast tests', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('destroys the open toasts when the provider is destroyed [ngtoast-49]', async () => {
		const { host, settle, roots } = await render();
		host.manager.add({ title: 'A', timeout: 0 });
		await settle();
		expect(roots()).toHaveLength(1);

		host.shown.set(false);
		await settle();

		expect(destroyed).toEqual(['A']);
		expect(roots()).toHaveLength(0);
	});

	it('destroys a closing toast right away when the provider is destroyed [ngtoast-50]', async () => {
		const { host, settle, roots } = await render();
		const id = host.manager.add({ title: 'A', timeout: 0 });
		await settle();
		const root = roots()[0];
		if (root === undefined) throw new Error('no toast root');
		const pending = pendingAnimation(root);
		host.manager.close(id);
		await settle(20);
		expect(root).toHaveAttribute('data-ending-style');
		expect(root.isConnected).toBe(true);

		host.shown.set(false);
		await settle();

		expect(destroyed).toEqual(['A']);
		expect(root.isConnected).toBe(false);
		pending.finish();
	});

	it('keeps the toast mounted with data-ending-style until its exit animation ends [ngtoast-60]', async () => {
		const { host, settle, roots } = await render();
		const onRemove = vi.fn();
		const id = host.manager.add({ title: 'A', timeout: 0, onRemove });
		await settle();
		const root = roots()[0];
		if (root === undefined) throw new Error('no toast root');
		const pending = pendingAnimation(root);

		host.manager.close(id);
		await settle(20);
		expect(root).toHaveAttribute('data-ending-style');
		expect(root).not.toHaveAttribute('data-starting-style');
		await settle(20);
		expect(root.isConnected).toBe(true);
		expect(onRemove).not.toHaveBeenCalled();

		pending.finish();
		await settle();

		expect(root.isConnected).toBe(false);
		expect(onRemove).toHaveBeenCalledTimes(1);
	});

	it('counts each update of the toast in its updateKey, the counterpart of restarts() [ngtoast-112]', async () => {
		const { host, settle, roots } = await render();
		const id = host.manager.add({ title: 'A', timeout: 0 });
		await settle();
		const updateKey = () => roots()[0]?.getAttribute('data-update-key');
		expect(updateKey()).toBe('0');

		host.manager.update(id, { title: 'B' });
		host.manager.update(id, { timeout: 1000 });
		await settle();

		expect(updateKey()).toBe('2');
	});
});
