import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialog, BrnDialogImports } from '../index';
import { backdrops, find, get, settle, wait } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<main data-testid="page"><button data-testid="outside">Outside</button></main>
		<aside data-testid="already-inert" inert></aside>
		<div aria-live="polite" data-testid="live"></div>
		<div brnDialog #first="brnDialog" (openChangeDetails)="reasons.push($event.reason); keep() && $event.cancel()">
			<div brnDialogContent *brnDialogPortal data-testid="first" style="position: fixed; top: 50px; left: 50px">
				<input data-testid="first-field" />
				<button brnDialogClose>Close</button>
			</div>
		</div>
		<div brnDialog #second="brnDialog">
			<div brnDialogContent *brnDialogPortal data-testid="second" style="position: fixed; top: 150px; left: 150px">
				<input data-testid="second-field" />
				<button brnDialogClose>Close</button>
			</div>
		</div>
	`,
})
class Host {
	public readonly first = viewChild.required<BrnDialog>('first');
	public readonly second = viewChild.required<BrnDialog>('second');
	public readonly keep = signal(false);
	public readonly reasons: string[] = [];
}

describe('BrnDialog and the page behind it', () => {
	let fixture: ComponentFixture<Host>;
	const root = document.documentElement;
	const inert = (id: string) => get(id).closest('[inert]') !== null;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
		document.querySelectorAll('[data-testid="toast"]').forEach((toast) => toast.remove());
	});

	it('keeps the page blocked under the second dialog when the first closes first, and frees it when both are gone [ngdlg-69, ngdlg-99]', async () => {
		fixture.componentInstance.first().api.open();
		await settle(fixture);
		fixture.componentInstance.second().api.open();
		await settle(fixture);
		expect(inert('first')).toBe(true);
		expect(inert('second')).toBe(false);

		fixture.componentInstance.first().api.close();
		await settle(fixture);
		expect(find('first')).toBeNull();
		expect(root.style.overflow).toBe('hidden');
		expect(inert('page')).toBe(true);
		expect(inert('second')).toBe(false);

		fixture.componentInstance.second().api.close();
		await settle(fixture);
		expect(root.style.overflow).toBe('');
		expect(inert('page')).toBe(false);
		expect(get('already-inert').hasAttribute('inert')).toBe(true);
		expect(backdrops()).toHaveLength(0);
	});

	it('frees the lower dialog and keeps the page blocked when the upper dialog closes [ngdlg-70, ngdlg-72]', async () => {
		fixture.componentInstance.first().api.open();
		await settle(fixture);
		fixture.componentInstance.second().api.open();
		await settle(fixture);

		fixture.componentInstance.second().api.close();
		await settle(fixture);
		expect(inert('first')).toBe(false);
		expect(inert('page')).toBe(true);
		expect(root.style.overflow).toBe('hidden');

		fixture.componentInstance.first().api.close();
		await settle(fixture);
		expect(inert('page')).toBe(false);
		expect(root.style.overflow).toBe('');
		expect(document.querySelectorAll('body > [inert]:not([data-testid="already-inert"])')).toHaveLength(0);
	});

	it('makes an element added to the body while one dialog is open inert when the next dialog opens [ngdlg-73]', async () => {
		fixture.componentInstance.first().api.open();
		await settle(fixture);
		const added = document.createElement('div');
		added.dataset['testid'] = 'toast';
		document.body.append(added);
		expect(added.hasAttribute('inert')).toBe(false);

		fixture.componentInstance.second().api.open();
		await settle(fixture);
		expect(added.hasAttribute('inert')).toBe(true);

		fixture.componentInstance.second().api.close();
		await settle(fixture);
		expect(added.hasAttribute('inert')).toBe(false);
	});

	it('leaves a live region usable while a modal dialog is open [ngdlg-65]', async () => {
		fixture.componentInstance.first().api.open();
		await settle(fixture);
		expect(inert('page')).toBe(true);
		expect(inert('live')).toBe(false);
	});

	it('stays open when focus moves to an element added to the body after it opened [ngdlg-66]', async () => {
		fixture.componentInstance.first().api.open();
		await settle(fixture);
		const toast = document.createElement('button');
		toast.dataset['testid'] = 'toast';
		document.body.append(toast);

		toast.focus();
		await settle(fixture);
		expect(get('first').hasAttribute('data-open')).toBe(true);
		expect(fixture.componentInstance.reasons).toEqual(['imperative-action']);
	});

	it('gives focus back to the field when a press on the backdrop does not close the dialog [ngdlg-146]', async () => {
		fixture.componentInstance.first().api.open();
		await settle(fixture);
		fixture.componentInstance.keep.set(true);
		get('first-field').focus();

		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'));
		await wait(50);
		await settle(fixture);
		expect(get('first').hasAttribute('data-open')).toBe(true);
		expect(document.activeElement).toBe(get('first-field'));
	});

	it('gives focus back to the field when a press on the backdrop is cancelled [ngdlg-148]', async () => {
		fixture.componentInstance.first().api.open();
		await settle(fixture);
		const field = get('first-field');
		field.focus();

		itemAt(backdrops(), 0, 'backdrops()').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
		field.blur();
		expect(document.activeElement).toBe(document.body);
		itemAt(backdrops(), 0, 'backdrops()').dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
		await wait(50);
		expect(document.activeElement).toBe(field);
		expect(get('first').hasAttribute('data-open')).toBe(true);
	});
});
