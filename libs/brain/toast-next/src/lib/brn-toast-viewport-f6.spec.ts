import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnToastImports } from '../index';
import { brnCreateToastManager } from './brn-toast-manager';
import { ToastTestList } from './brn-toast-testing.test';

type ViewportFocus = 'focus-first-toast' | 'close-all';

@Component({
	imports: [BrnToastImports, ToastTestList],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="origin">origin</button>
		<button data-testid="other">other</button>
		<div brnToastProvider #first="brnToastProvider" [toastManager]="manager">
			<span brnToastFocusGuard></span>
			<div brnToastViewport data-testid="viewport" (focus)="viewportFocused($event)">
				<span brnToastFocusGuard></span>
				<brn-toast-test-list [provider]="first" />
				<span brnToastFocusGuard></span>
			</div>
		</div>
		<div brnToastProvider #second="brnToastProvider" [toastManager]="otherManager">
			<span brnToastFocusGuard></span>
			<div brnToastViewport data-testid="other-viewport">
				<span brnToastFocusGuard></span>
				<brn-toast-test-list [provider]="second" />
				<span brnToastFocusGuard></span>
			</div>
		</div>
	`,
})
class TwoProvidersHost {
	public readonly manager = brnCreateToastManager();
	public readonly otherManager = brnCreateToastManager();
	public readonly onFocus = signal<ViewportFocus>('focus-first-toast');

	protected viewportFocused(event: FocusEvent): void {
		if (event.target !== event.currentTarget || !(event.currentTarget instanceof HTMLElement)) return;
		if (this.onFocus() === 'close-all') this.manager.close();
		else event.currentTarget.querySelector<HTMLElement>('[data-testid="root"]')?.focus();
	}
}

async function render(onFocus: ViewportFocus) {
	const fixture = TestBed.createComponent(TwoProvidersHost);
	fixture.componentInstance.onFocus.set(onFocus);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const host = fixture.componentInstance;
	const root = fixture.nativeElement as HTMLElement;
	const settle = async () => {
		await vi.advanceTimersByTimeAsync(0);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	host.manager.add({ title: 'title' });
	await settle();
	host.otherManager.add({ title: 'other' });
	await settle();
	const origin = root.querySelector<HTMLElement>('[data-testid="origin"]');
	if (origin === null) throw new Error('no origin button');
	return { root, origin, settle };
}

describe('BrnToast viewport F6 with a consumer focus handler', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('keeps focus where the viewport moves it on F6 and returns it to the F6 origin [toast-187]', async () => {
		const { root, origin, settle } = await render('focus-first-toast');
		origin.focus();

		await userEvent.keyboard('{F6}');
		await settle();
		expect(root.querySelectorAll('[data-testid="root"]')[0]).toHaveFocus();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await settle();

		expect(origin).toHaveFocus();
	});

	it('returns focus to the F6 origin when focusing the viewport closes the last toast [toast-188]', async () => {
		const { origin, settle } = await render('close-all');
		origin.focus();

		await userEvent.keyboard('{F6}');
		await settle();

		expect(origin).toHaveFocus();
	});
});
