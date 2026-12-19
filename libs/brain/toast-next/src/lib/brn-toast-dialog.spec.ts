import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { useToastClock } from './brn-toast-testing.test';

@Component({
	imports: [BrnToastImports, BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #provider="brnToastProvider">
			<div brnToastViewport>
				@for (toast of provider.toasts(); track toast.id) {
					<div brnToastRoot [toast]="toast" data-testid="toast-root">
						<h2 brnToastTitle data-testid="toast-title">{{ toast.content.title }}</h2>
						<p brnToastDescription data-testid="toast-description">{{ toast.content.description }}</p>
						<button brnToastClose aria-label="close"></button>
					</div>
				}
			</div>
			<brn-toast-announcer />
			<div brnDialog [open]="open()">
				<div brnDialogPopup *brnDialogPortal data-testid="dialog">
					<button data-testid="add" (click)="provider.add(next())">add</button>
				</div>
			</div>
		</div>
	`,
})
class ToastInDialogHost {
	public readonly open = signal(true);
	public readonly next = signal<{ title: string; description: string; priority: 'low' | 'high' }>({
		title: 'Toast in dialog',
		description: 'This toast is in a dialog',
		priority: 'low',
	});
}

async function render(setup: (host: ToastInDialogHost) => void): Promise<ComponentFixture<ToastInDialogHost>> {
	const fixture = TestBed.createComponent(ToastInDialogHost);
	setup(fixture.componentInstance);
	fixture.autoDetectChanges();
	await vi.advanceTimersByTimeAsync(0);
	await fixture.whenStable();
	return fixture;
}

async function clickAdd(fixture: ComponentFixture<ToastInDialogHost>): Promise<void> {
	const add = document.querySelector<HTMLElement>('[data-testid="add"]');
	if (add === null) throw new Error('no add button');
	add.click();
	await vi.advanceTimersByTimeAsync(0);
	fixture.detectChanges();
	await fixture.whenStable();
}

function byTestId(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

describe('BrnToast in a dialog', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('toasts in dialogs are accessible and not aria-hidden [toast-156]', async () => {
		const fixture = await render(() => undefined);
		expect(document.querySelector('[role="dialog"]')).not.toBe(null);

		await clickAdd(fixture);
		const toastRoot = byTestId('toast-root');
		expect(toastRoot).not.toBe(null);
		expect(toastRoot?.closest('[aria-hidden="true"],[inert]')).toBe(null);
		expect(byTestId('toast-title')).toHaveTextContent('Toast in dialog');
		expect(byTestId('toast-description')).toHaveTextContent('This toast is in a dialog');
		fixture.componentInstance.open.set(false);
		await vi.advanceTimersByTimeAsync(100);
	});

	it('high priority toasts in dialogs have correct accessibility structure [toast-157]', async () => {
		const fixture = await render((host) => {
			host.next.set({ title: 'High priority toast', description: 'This is urgent', priority: 'high' });
		});
		await clickAdd(fixture);
		expect(byTestId('toast-root')).toHaveAttribute('aria-hidden', 'true');
		expect(document.querySelector('[role="alert"]')).not.toBe(null);
		fixture.componentInstance.open.set(false);
		await vi.advanceTimersByTimeAsync(100);
	});
});
