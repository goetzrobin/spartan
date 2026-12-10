import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, BrnDialogService, provideBrnDialogConfig } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p data-testid="plain">Plain</p>
	`,
})
class Plain {}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<main data-testid="page"><button data-testid="page-button">Page</button></main>
		<div brnDialog>
			<button brnDialogTrigger data-testid="open">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 20px; left: 20px">
				<div brnDialog>
					<button brnDialogTrigger data-testid="open-inner">Inner</button>
					<div brnDialogContent *brnDialogPortal data-testid="inner" style="position: fixed; top: 80px; left: 80px">
						Inner
					</div>
				</div>
			</div>
		</div>
	`,
})
class DefaultHost {}

@Component({
	selector: 'brn-test-component-config',
	imports: [BrnDialogImports],
	providers: [provideBrnDialogConfig({ modal: false })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="open">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="drawer" style="position: fixed; top: 20px; left: 20px">
				<div brnDialog>
					<button brnDialogTrigger data-testid="open-inner">Inner</button>
					<div brnDialogContent *brnDialogPortal data-testid="inner" style="position: fixed; top: 80px; left: 80px">
						Inner
					</div>
				</div>
			</div>
		</div>
	`,
})
class ComponentConfigHost {}

const isModal = (id: string) => get(id).getAttribute('aria-modal') === 'true';
const pageInert = () => get('page').closest('[inert]') !== null;

describe('provideBrnDialogConfig', () => {
	afterEach(() => {
		document.querySelectorAll('[data-brn-dialog-host]').forEach((host) => host.remove());
		document.documentElement.style.overflow = '';
	});

	it('opens non-modal from the global configuration [ngdlg-94]', async () => {
		TestBed.configureTestingModule({ providers: [provideBrnDialogConfig({ modal: false })] });
		const fixture = TestBed.createComponent(DefaultHost);
		await settle(fixture);
		await userEvent.click(get('open'));
		await settle(fixture);
		expect(isModal('dialog')).toBe(false);
		expect(pageInert()).toBe(false);
		fixture.destroy();
	});

	it('falls back to the global configuration when open() is given an undefined modal [ngdlg-95]', async () => {
		TestBed.configureTestingModule({ providers: [provideBrnDialogConfig({ modal: false })] });
		const service = TestBed.inject(BrnDialogService);
		const ref = service.open(Plain, { modal: undefined });
		await settle();
		const dialog = get('plain').closest<HTMLElement>('[role="dialog"]');
		expect(dialog?.getAttribute('aria-modal')).not.toBe('true');
		expect(document.documentElement.style.overflow).toBe('');
		ref.close();
		await settle();
	});

	it('opens non-modal from a configuration provided by a component [ngdlg-97]', async () => {
		const fixture = TestBed.createComponent(ComponentConfigHost);
		await settle(fixture);
		await userEvent.click(get('open'));
		await settle(fixture);
		expect(isModal('drawer')).toBe(false);
		fixture.destroy();
	});

	it('opens a dialog from inside it with the configuration it was opened from [ngdlg-98]', async () => {
		const fixture = TestBed.createComponent(ComponentConfigHost);
		await settle(fixture);
		await userEvent.click(get('open'));
		await settle(fixture);
		await userEvent.click(get('open-inner'));
		await settle(fixture);
		expect(isModal('inner')).toBe(false);
		fixture.destroy();
	});

	it('stays modal by default, and an input still wins over the configuration', async () => {
		TestBed.configureTestingModule({
			providers: [provideBrnDialogConfig({ closeOnEscape: false, role: 'alertdialog' })],
		});
		const fixture = TestBed.createComponent(DefaultHost);
		await settle(fixture);
		await userEvent.click(get('open'));
		await settle(fixture);
		expect(isModal('dialog')).toBe(true);
		expect(get('dialog').getAttribute('role')).toBe('alertdialog');
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('dialog')).not.toBeNull();
		fixture.destroy();
	});
});

describe('BrnDialogService and navigation', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Plain }])] });
	});

	afterEach(async () => {
		TestBed.inject(BrnDialogService).closeAll();
		await settle();
		await TestBed.inject(Router).navigateByUrl('/');
	});

	it('closes a dialog when the route changes [ngdlg-53]', async () => {
		const service = TestBed.inject(BrnDialogService);
		service.open(Plain);
		await settle();
		expect(service.openDialogs()).toHaveLength(1);

		await TestBed.inject(Router).navigateByUrl('/other');
		await settle();
		expect(service.openDialogs()).toHaveLength(0);
	});

	it('keeps a dialog open across a route change with closeOnNavigation false [ngdlg-54]', async () => {
		const service = TestBed.inject(BrnDialogService);
		service.open(Plain, { closeOnNavigation: false });
		await settle();

		await TestBed.inject(Router).navigateByUrl('/other');
		await settle();
		expect(service.openDialogs()).toHaveLength(1);
	});

	it('closes only the dialogs that close on navigation [ngdlg-55]', async () => {
		const service = TestBed.inject(BrnDialogService);
		const kept = service.open(Plain, { closeOnNavigation: false });
		service.open(Plain);
		await settle();
		expect(service.openDialogs()).toHaveLength(2);

		await TestBed.inject(Router).navigateByUrl('/other');
		await settle();
		expect(service.openDialogs()).toEqual([kept]);
	});

	it('keeps dialogs open across a route change when the global configuration turns closing off', async () => {
		TestBed.resetTestingModule();
		TestBed.configureTestingModule({
			providers: [
				provideRouter([{ path: '**', component: Plain }]),
				provideBrnDialogConfig({ closeOnNavigation: false }),
			],
		});
		const service = TestBed.inject(BrnDialogService);
		service.open(Plain);
		await settle();

		await TestBed.inject(Router).navigateByUrl('/elsewhere');
		await settle();
		expect(service.openDialogs()).toHaveLength(1);
	});
});
