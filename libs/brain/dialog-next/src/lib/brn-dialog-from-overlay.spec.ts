import { ChangeDetectionStrategy, Component, type TemplateRef, inject, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, BrnDialogService, createBrnDialogHandle } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="menu-trigger">Menu</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<button brnMenuItem brnDialogTrigger [handle]="handle" data-testid="item">Delete...</button>
				<ng-container brnSubmenu>
					<button brnSubmenuTrigger data-testid="submenu-trigger">More</button>
					<div brnMenuContent *brnMenuPortal data-testid="submenu">
						<button brnMenuItem brnDialogTrigger [handle]="handle" data-testid="submenu-item">Archive...</button>
					</div>
				</ng-container>
			</div>
		</div>
		<div brnDialog [handle]="handle">
			<div brnDialogContent *brnDialogPortal data-testid="dialog">
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class MenuDialogHost {
	public readonly handle = createBrnDialogHandle();
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="menu-trigger">Menu</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="item" (click)="openDialog()">Delete...</button>
			</div>
		</div>
		<ng-template #dialog let-context>
			<div data-testid="dialog">
				<button data-testid="close" (click)="context.close()">Close</button>
			</div>
		</ng-template>
	`,
})
class MenuServiceDialogHost {
	private readonly _service = inject(BrnDialogService);
	private readonly _dialog = viewChild.required<TemplateRef<unknown>>('dialog');

	public openDialog(): void {
		this._service.open(this._dialog());
	}
}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="popoverOpen()" (openChange)="popoverOpen.set($event)">
			<button brnPopoverTrigger data-testid="popover-trigger">Popover</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="popover">
				<button brnDialogTrigger [handle]="handle" data-testid="item">Open</button>
			</div>
		</div>
		<div brnDialog [handle]="handle">
			<div brnDialogContent *brnDialogPortal data-testid="dialog">
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class PopoverDialogHost {
	public readonly handle = createBrnDialogHandle();
	public readonly popoverOpen = signal(false);
}

describe('BrnDialog opened from a menu or popover', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		TestBed.inject(BrnDialogService).closeAll();
		fixture.destroy();
	});

	async function render(host: new () => unknown): Promise<void> {
		fixture = TestBed.createComponent(host);
		await settle(fixture);
	}

	async function press(id: string): Promise<void> {
		get(id).focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
	}

	async function closeDialog(): Promise<void> {
		await press('close');
		expect(find('dialog')).toBeNull();
	}

	it('gives focus to the menu trigger when a dialog opened from a menu item closes [ngdlg-118]', async () => {
		await render(MenuDialogHost);
		await press('menu-trigger');
		await press('item');
		expect(get('dialog')).toBeTruthy();
		expect(find('menu')).toBeNull();

		await closeDialog();

		expect(document.activeElement).toBe(get('menu-trigger'));
	});

	it('gives focus to the menu trigger when a dialog opened with open() from a menu item closes [ngdlg-119]', async () => {
		await render(MenuServiceDialogHost);
		await press('menu-trigger');
		await press('item');
		expect(get('dialog')).toBeTruthy();
		expect(find('menu')).toBeNull();

		await closeDialog();

		expect(document.activeElement).toBe(get('menu-trigger'));
	});

	it('gives focus to the root menu trigger when a dialog opened from a submenu item closes [ngdlg-121]', async () => {
		await render(MenuDialogHost);
		await press('menu-trigger');
		await press('submenu-trigger');
		await press('submenu-item');
		expect(get('dialog')).toBeTruthy();
		expect(find('menu')).toBeNull();

		await closeDialog();

		expect(document.activeElement).toBe(get('menu-trigger'));
	});

	it('gives focus to the popover trigger when the popover closed before the dialog [ngdlg-122]', async () => {
		await render(PopoverDialogHost);
		await press('popover-trigger');
		await press('item');
		expect(get('dialog')).toBeTruthy();

		(fixture.componentInstance as PopoverDialogHost).popoverOpen.set(false);
		await settle(fixture);
		expect(find('popover')).toBeNull();

		await closeDialog();

		expect(document.activeElement).toBe(get('popover-trigger'));
	});
});
