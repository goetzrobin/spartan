import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogClose, BrnDialogService, BrnDialogTitle } from '../index';
import { settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogTitle, BrnDialogClose],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<h2 brnDialogTitle>Notice</h2>
		<button brnDialogClose data-testid="cancel">Cancel</button>
	`,
})
class Notice {}

const hosts = () => document.querySelectorAll('[data-brn-dialog-host]');
const dialogs = () => document.querySelectorAll('[role="dialog"]');

describe('BrnDialogService lifecycle', () => {
	let service: BrnDialogService;
	const results: unknown[] = [];

	beforeEach(() => {
		service = TestBed.inject(BrnDialogService);
		results.length = 0;
	});

	afterEach(() => {
		hosts().forEach((host) => host.remove());
	});

	it('emits closed$ and removes its host when the ref is closed right after open()', async () => {
		const ref = service.open<string>(Notice);
		ref.closed$.subscribe((result) => results.push(result));
		ref.close('early');
		await settle();

		expect(results).toEqual(['early']);
		expect(hosts()).toHaveLength(0);
		expect(dialogs()).toHaveLength(0);
	});

	it('emits closed$ when the ref is closed before the dialog has rendered [ngdlg-77]', async () => {
		const ref = service.open<string>(Notice);
		ref.closed$.subscribe((result) => results.push(result));
		await Promise.resolve();
		ref.close('soon');
		await settle();

		expect(results).toEqual(['soon']);
		expect(hosts()).toHaveLength(0);
		expect(dialogs()).toHaveLength(0);
	});

	it('emits closed$ for every open dialog when the application is destroyed [ngdlg-124]', async () => {
		const first = service.open(Notice);
		const second = service.open(Notice);
		first.closed$.subscribe(() => results.push('first'));
		second.closed$.subscribe(() => results.push('second'));
		await settle();
		expect(dialogs()).toHaveLength(2);

		TestBed.resetTestingModule();
		expect(results.sort()).toEqual(['first', 'second']);
		expect(hosts()).toHaveLength(0);
		expect(dialogs()).toHaveLength(0);
	});
});

describe('BrnDialogService bookkeeping', () => {
	let service: BrnDialogService;

	beforeEach(() => {
		service = TestBed.inject(BrnDialogService);
	});

	afterEach(() => {
		hosts().forEach((host) => host.remove());
	});

	it('lists the open dialogs and drops each one when it has closed [ngdlg-13, ngdlg-50]', async () => {
		expect(service.openDialogs()).toEqual([]);
		const first = service.open(Notice);
		const second = service.open(Notice);
		await settle();
		expect(service.openDialogs()).toEqual([first, second]);

		first.close();
		await settle();
		expect(service.openDialogs()).toEqual([second]);
		second.close();
		await settle();
		expect(service.openDialogs()).toEqual([]);
	});

	it('closes every open dialog with closeAll() and then emits afterAllClosed once [ngdlg-16, ngdlg-125]', async () => {
		let allClosed = 0;
		service.afterAllClosed.subscribe(() => allClosed++);
		const refs = [service.open(Notice), service.open(Notice), service.open(Notice)];
		const closed: number[] = [];
		refs.forEach((ref, index) => ref.closed$.subscribe(() => closed.push(index)));
		await settle();

		service.closeAll();
		await settle();
		expect(closed.sort()).toEqual([0, 1, 2]);
		expect(dialogs()).toHaveLength(0);
		expect(allClosed).toBe(1);
	});

	it('passes the dismissal options to the dialog [ngdlg-49, ngdlg-52]', async () => {
		const ref = service.open(Notice, { modal: false, disablePointerDismissal: true, closeOnEscape: false });
		await settle();
		expect(itemAt(dialogs(), 0, 'dialogs()').hasAttribute('aria-modal')).toBe(false);

		await userEvent.keyboard('{Escape}');
		await userEvent.click(document.body, { position: { x: 5, y: 400 } });
		await settle();
		expect(ref.open()).toBe(true);
		ref.close();
		await settle();
		expect(dialogs()).toHaveLength(0);
	});

	it('gives the content the role from the options [ngdlg-3]', async () => {
		const ref = service.open(Notice, { dialogRole: 'alertdialog' });
		await settle();
		expect(document.querySelector('[role="alertdialog"]')?.getAttribute('aria-modal')).toBe('true');
		ref.close();
		await settle();
	});

	it('focuses what initialFocus names', async () => {
		const ref = service.open(Notice, { initialFocus: false, modal: false });
		await settle();
		expect(itemAt(dialogs(), 0, 'dialogs()').contains(document.activeElement)).toBe(false);
		ref.close();
		await settle();
	});
});
