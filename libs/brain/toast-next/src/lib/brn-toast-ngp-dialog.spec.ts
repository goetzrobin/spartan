import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { BrnToastProvider } from './brn-toast-provider';
import { ToastTestList } from './brn-toast-testing.test';

@Component({
	imports: [BrnToastImports, BrnDialogImports, ToastTestList],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #provider="brnToastProvider">
			<div brnToastViewport data-testid="viewport" style="position: fixed; top: 0; right: 0; width: 320px">
				<brn-toast-test-list [provider]="provider" />
			</div>
			<div brnDialog [open]="open()" [modal]="true" (openChange)="openChanges.push($event)">
				<div brnDialogPopup *brnDialogPortal data-testid="dialog">
					<button data-testid="dialog-button">Inside</button>
				</div>
			</div>
		</div>
	`,
})
class ToastWithDialogHost {
	public readonly open = signal(true);
	public readonly openChanges: boolean[] = [];
}

interface DialogTest {
	readonly fixture: ComponentFixture<ToastWithDialogHost>;
	readonly provider: BrnToastProvider;
	readonly dialogButton: HTMLElement;
	readonly id: string;
	settle(ms?: number): Promise<void>;
}

function byTestId(id: string): HTMLElement {
	const found = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (found === null) throw new Error(`no element with the test id ${id}`);
	return found;
}

function pressKey(key: string): KeyboardEvent {
	const target = document.activeElement ?? document.body;
	const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
	target.dispatchEvent(event);
	return event;
}

async function openDialogWithToast(): Promise<DialogTest> {
	const fixture = TestBed.createComponent(ToastWithDialogHost);
	fixture.autoDetectChanges();
	const settle = async (ms = 0) => {
		await vi.advanceTimersByTimeAsync(ms);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	await settle();
	const providerDebug = fixture.debugElement.children.find(
		(child) => child.attributes['brnToastProvider'] !== undefined,
	);
	if (providerDebug === undefined) throw new Error('dialog host: no provider element');
	const provider = providerDebug.injector.get(BrnToastProvider);
	await settle(16);
	const dialogButton = byTestId('dialog-button');
	dialogButton.focus();
	const id = provider.add({ title: 'toast', timeout: 0 });
	await settle();
	return { fixture, provider, dialogButton, id, settle };
}

describe('BrnToast with a modal dialog open, after the ng-primitives toast keyboard tests', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
	});

	afterEach(async () => {
		vi.useRealTimers();
	});

	it('lets F6 move focus out of the focus trap to the toasts [ngtoast-40]', async () => {
		const test = await openDialogWithToast();

		pressKey('F6');
		expect(document.activeElement).toBe(byTestId('viewport'));

		await test.settle(50);
		expect(document.activeElement).toBe(byTestId('viewport'));
		test.fixture.destroy();
	});

	it('returns focus into the dialog on F6 without closing it [ngtoast-41]', async () => {
		const test = await openDialogWithToast();
		pressKey('F6');
		expect(document.activeElement).toBe(byTestId('viewport'));

		pressKey('F6');

		expect(document.activeElement).toBe(test.dialogButton);
		await test.settle(50);
		expect(document.querySelector('[data-testid="dialog"]')).not.toBe(null);
		expect(test.fixture.componentInstance.openChanges).toEqual([]);
		test.fixture.destroy();
	});

	it('keeps the dialog open when a toast is clicked [ngtoast-42]', async () => {
		const test = await openDialogWithToast();
		const action = byTestId('action');

		action.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }));
		action.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
		action.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerType: 'mouse' }));
		action.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
		action.click();

		await test.settle(50);
		expect(document.querySelector('[data-testid="dialog"]')).not.toBe(null);
		expect(test.fixture.componentInstance.openChanges).toEqual([]);
		test.fixture.destroy();
	});

	it('returns focus into the dialog when a clicked toast dismisses itself [ngtoast-43]', async () => {
		const test = await openDialogWithToast();
		const action = byTestId('action');
		action.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }));
		const pointerFocus: FocusOptions & { readonly focusVisible: boolean } = { focusVisible: false };
		action.focus(pointerFocus);
		expect(document.activeElement).toBe(action);
		expect(action.matches(':focus-visible')).toBe(false);

		test.provider.close(test.id);
		await test.settle(20);

		expect(document.activeElement).toBe(test.dialogButton);
		test.fixture.destroy();
	});
});
