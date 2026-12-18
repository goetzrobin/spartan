import { ChangeDetectionStrategy, Component, Directive, Injector, inject, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { userEvent } from 'vitest/browser';
import { BrnDialog, BrnDialogImports, BrnDialogService, provideBrnDialogConfig } from '../index';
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
			<div brnDialogPopup *brnDialogPortal data-testid="dialog" style="position: fixed; top: 20px; left: 20px">
				<div brnDialog>
					<button brnDialogTrigger data-testid="open-inner">Inner</button>
					<div brnDialogPopup *brnDialogPortal data-testid="inner" style="position: fixed; top: 80px; left: 80px">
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
			<div brnDialogPopup *brnDialogPortal data-testid="drawer" style="position: fixed; top: 20px; left: 20px">
				<div brnDialog>
					<button brnDialogTrigger data-testid="open-inner">Inner</button>
					<div brnDialogPopup *brnDialogPortal data-testid="inner" style="position: fixed; top: 80px; left: 80px">
						Inner
					</div>
				</div>
			</div>
		</div>
	`,
})
class ComponentConfigHost {}

@Directive({
	selector: '[brnTestInnerConfig]',
	providers: [provideBrnDialogConfig({ closeOnEscape: undefined, dialogRole: 'alertdialog' })],
})
class InnerConfig {
	public readonly injector = inject(Injector);
}

@Component({
	imports: [BrnDialogImports, InnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestInnerConfig>
			<div
				brnDialog
				#dialog="brnDialog"
				[closeOnEscape]="closeOnEscape()"
				[disablePointerDismissal]="disablePointerDismissal()"
				[dialogRole]="role()"
				[triggerRemoved]="triggerRemoved()"
			></div>
		</div>
	`,
})
class SettingsHost {
	public readonly closeOnEscape = signal<boolean | undefined>(undefined);
	public readonly disablePointerDismissal = signal<boolean | undefined>(undefined);
	public readonly role = signal<'dialog' | 'alertdialog' | undefined>(undefined);
	public readonly triggerRemoved = signal<'keep' | 'close' | undefined>(undefined);
	public readonly dialog = viewChild.required(BrnDialog);
	public readonly inner = viewChild.required(InnerConfig);
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<main data-testid="page">Page</main>
		<div brnDialog [modal]="options()?.modal">
			<button brnDialogTrigger data-testid="open">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="dialog" style="position: fixed; top: 20px; left: 20px">
				Text
			</div>
		</div>
	`,
})
class ModalInputHost {
	public readonly options = signal<{ readonly modal: boolean | 'trap-focus' | undefined }>({ modal: undefined });
	public readonly dialog = viewChild.required(BrnDialog);
}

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

	it.each([
		{ config: false, modal: undefined, applies: false },
		{ config: true, modal: undefined, applies: true },
		{ config: 'trap-focus', modal: undefined, applies: 'trap-focus' },
		{ config: true, modal: 'trap-focus', applies: 'trap-focus' },
		{ config: true, modal: false, applies: false },
		{ config: false, modal: true, applies: true },
	] as const)(
		'takes modal $applies from the input $modal and the config $config',
		async ({ config, modal, applies }) => {
			TestBed.configureTestingModule({ providers: [provideBrnDialogConfig({ modal: config })] });
			const fixture = TestBed.createComponent(ModalInputHost);
			fixture.componentInstance.options.set({ modal });
			await settle(fixture);
			expect(fixture.componentInstance.dialog().settings.modal()).toBe(applies);
			await userEvent.click(get('open'));
			await settle(fixture);
			expect(isModal('dialog')).toBe(applies === true);
			expect(pageInert()).toBe(applies !== false);
			fixture.destroy();
		},
	);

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
			providers: [provideBrnDialogConfig({ closeOnEscape: false, dialogRole: 'alertdialog' })],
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

	it('inherits each key that a nested configuration does not set, and an unset input takes it', async () => {
		TestBed.configureTestingModule({
			providers: [
				provideBrnDialogConfig({ closeOnEscape: false, disablePointerDismissal: true, triggerRemoved: 'close' }),
			],
		});
		const fixture = TestBed.createComponent(SettingsHost);
		await settle(fixture);
		const host = fixture.componentInstance;
		const settings = () => {
			const { closeOnEscape, disablePointerDismissal, dialogRole, triggerRemoved } = host.dialog().settings;
			return [closeOnEscape(), disablePointerDismissal(), dialogRole(), triggerRemoved()];
		};
		expect(settings()).toEqual([false, true, 'alertdialog', 'close']);
		host.closeOnEscape.set(true);
		host.disablePointerDismissal.set(false);
		host.role.set('dialog');
		host.triggerRemoved.set('keep');
		await settle(fixture);
		expect(settings()).toEqual([true, false, 'dialog', 'keep']);
		fixture.destroy();
	});

	it('gives a dialog of the service the configuration of its injector, per key', async () => {
		TestBed.configureTestingModule({ providers: [provideBrnDialogConfig({ modal: false })] });
		const fixture = TestBed.createComponent(SettingsHost);
		await settle(fixture);
		const injector = fixture.componentInstance.inner().injector;
		TestBed.inject(BrnDialogService).open(Plain, { injector });
		await settle(fixture);
		const dialog = document.querySelector('[role="alertdialog"]');
		expect(dialog).not.toBeNull();
		expect(dialog?.getAttribute('aria-modal')).not.toBe('true');
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('plain')).toBeNull();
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
