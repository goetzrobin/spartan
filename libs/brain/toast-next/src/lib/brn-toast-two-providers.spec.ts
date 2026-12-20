import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnToastImports } from '../index';
import { brnCreateToastManager } from './brn-toast-manager';
import { ToastTestList } from './brn-toast-testing.test';

@Component({
	imports: [BrnToastImports, ToastTestList],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="origin">origin</button>
		<div brnToastProvider #first="brnToastProvider" [toastManager]="firstManager">
			<div brnToastViewport data-testid="first-viewport">
				<brn-toast-test-list [provider]="first" />
			</div>
		</div>
		<div brnToastProvider #second="brnToastProvider" [toastManager]="secondManager">
			<div brnToastViewport data-testid="second-viewport">
				<brn-toast-test-list [provider]="second" />
			</div>
		</div>
		<button data-testid="page">page</button>
	`,
})
class TwoProvidersHost {
	public readonly firstManager = brnCreateToastManager();
	public readonly secondManager = brnCreateToastManager();
}

async function render() {
	const fixture = TestBed.createComponent(TwoProvidersHost);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const element = fixture.nativeElement as HTMLElement;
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
	const host = fixture.componentInstance;
	const firstId = host.firstManager.add({ title: 'first', timeout: 0 });
	await settle();
	const secondId = host.secondManager.add({ title: 'second', timeout: 0 });
	await settle();
	const within = (testId: string, selector: string): HTMLElement => {
		const found = get(testId).querySelector<HTMLElement>(selector);
		if (found === null) throw new Error(`nothing matches ${selector} in ${testId}`);
		return found;
	};
	const closeFirst = async () => {
		host.firstManager.close(firstId);
		await vi.advanceTimersByTimeAsync(20);
		await settle();
	};
	const closeSecond = async () => {
		host.secondManager.close(secondId);
		await vi.advanceTimersByTimeAsync(20);
		await settle();
	};
	return { get, settle, within, host, closeFirst, closeSecond };
}

function keyDown(target: HTMLElement, key: string, shiftKey = false): boolean {
	return target.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }));
}

describe('BrnToast with two providers', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it.each([
		{ name: 'with an F6 origin', enterWithF6: true },
		{ name: 'without an F6 origin', enterWithF6: false },
	])('handles F6 in the focused viewport $name before other providers [toast-194]', async ({ enterWithF6 }) => {
		const { get, settle } = await render();
		const origin = get('origin');
		origin.focus();
		const firstViewport = get('first-viewport');
		if (enterWithF6) {
			await userEvent.keyboard('{F6}');
		} else {
			firstViewport.focus();
		}
		await settle();
		expect(firstViewport).toHaveFocus();

		expect(keyDown(firstViewport, 'F6')).toBe(!enterWithF6);
		await settle();
		expect(enterWithF6 ? origin : firstViewport).toHaveFocus();
	});

	it.each([
		{ name: 'F6', exit: () => userEvent.keyboard('{F6}') },
		{ name: 'shift+Tab', exit: () => userEvent.keyboard('{Shift>}{Tab}{/Shift}') },
	])('returns focus to the page on $name after F6 with two providers [toast-197]', async ({ exit }) => {
		const { get, settle } = await render();
		const button = get('page');
		button.focus();

		await userEvent.keyboard('{F6}');
		await settle();
		expect([get('first-viewport'), get('second-viewport')]).toContain(document.activeElement);

		await exit();
		await settle();

		expect(button).toHaveFocus();
	});

	it('does not move focus to a toast of another provider when a toast reached with Tab closes [ngtoast-29]', async () => {
		const { get, settle, within, closeSecond } = await render();
		within('first-viewport', '[data-testid="action"]').focus();
		await userEvent.keyboard('{Tab}');
		await settle();
		expect(get('second-viewport').contains(document.activeElement)).toBe(true);

		await closeSecond();

		expect(get('first-viewport').contains(document.activeElement)).toBe(false);
		expect(document.activeElement).toBe(document.body);
	});

	it('returns focus to the page once the last toast of the entered viewport closes [ngtoast-35]', async () => {
		const { get, settle, closeFirst, closeSecond } = await render();
		const page = get('page');
		page.focus();
		await userEvent.keyboard('{F6}');
		await settle();
		expect(document.activeElement).toBe(get('first-viewport'));

		await closeFirst();
		expect(document.activeElement).toBe(page);

		await closeSecond();
		expect(document.activeElement).toBe(page);
	});

	it('moves F6 to the viewport that still shows toasts once the entered one is emptied [ngtoast-39]', async () => {
		const { get, settle, closeFirst } = await render();
		const page = get('page');
		page.focus();
		await userEvent.keyboard('{F6}');
		await settle();
		expect(document.activeElement).toBe(get('first-viewport'));

		await closeFirst();
		expect(document.activeElement).toBe(page);

		await userEvent.keyboard('{F6}');
		await settle();
		expect(document.activeElement).toBe(get('second-viewport'));

		await userEvent.keyboard('{F6}');
		await settle();
		expect(document.activeElement).toBe(page);
	});
});
