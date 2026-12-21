import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { BrnPopover, BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, createBrnDialogHandle, provideBrnDialogConfig } from '../index';
import { brnDialogChangeDetectionModes, find, get, settle } from './brn-dialog-testing';

@Component({
	selector: 'brn-test-menu-item',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '<ng-content />',
})
class TestMenuItem {}

@Component({
	imports: [BrnDialogImports, BrnMenuImports, TestMenuItem],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			@if (show()) {
				<button brnMenuTrigger data-testid="menu-trigger">Menu</button>
			}
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem brnDialogTrigger [handle]="handle" data-testid="item">Delete...</button>
				<brn-test-menu-item brnMenuItem brnDialogTrigger [handle]="handle" data-testid="component-item">
					Rename...
				</brn-test-menu-item>
				<ng-container brnSubmenu>
					<button brnSubmenuTrigger data-testid="submenu-trigger">More</button>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<button brnMenuItem brnDialogTrigger [handle]="handle" data-testid="submenu-item">Archive...</button>
					</div>
				</ng-container>
			</div>
		</div>
		<div brnDialog [handle]="handle">
			<div brnDialogPopup *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				Dialog
			</div>
		</div>
	`,
})
class MenuTriggerHost {
	public readonly handle = createBrnDialogHandle();
	public readonly show = signal(true);
}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover #popover="brnPopover">
			@if (show()) {
				<button brnPopoverTrigger data-testid="popover-trigger">Popover</button>
			}
			<div brnPopoverPopup *brnPopoverPortal data-testid="popover">
				<button brnDialogTrigger [handle]="handle" data-testid="trigger">Open</button>
			</div>
		</div>
		<div brnDialog [handle]="handle">
			<div brnDialogPopup *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				Dialog
			</div>
		</div>
	`,
})
class PopoverTriggerHost {
	public readonly popover = viewChild.required<BrnPopover>('popover');
	public readonly handle = createBrnDialogHandle();
	public readonly show = signal(true);
}

@Component({
	imports: [BrnDialogImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="menu-trigger">Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem brnDialogTrigger [handle]="first" data-testid="item">Open</button>
			</div>
		</div>
		<div brnDialog [handle]="first">
			<div brnDialogPopup *brnDialogPortal data-testid="first" style="position: fixed; top: 100px; left: 100px">
				@if (show()) {
					<button brnDialogTrigger [handle]="second" data-testid="nested-trigger">Open nested</button>
				}
			</div>
		</div>
		<div brnDialog [handle]="second">
			<div brnDialogPopup *brnDialogPortal data-testid="second" style="position: fixed; top: 150px; left: 150px">
				Nested
			</div>
		</div>
	`,
})
class DialogFromMenuDialogHost {
	public readonly first = createBrnDialogHandle();
	public readonly second = createBrnDialogHandle();
	public readonly show = signal(true);
}

function openDialogs(): number {
	return document.querySelectorAll('[brndialogpopup][data-open]').length;
}

describe.each(brnDialogChangeDetectionModes)(
	'BrnDialog trigger lifetime through menus and popovers (%s)',
	(_m, providers) => {
		beforeEach(() => {
			TestBed.configureTestingModule({
				providers: [...providers, provideBrnDialogConfig({ triggerRemoved: 'close' })],
			});
		});

		async function openMenuDialog(fixture: ComponentFixture<unknown>, item: string): Promise<void> {
			await userEvent.click(get('menu-trigger'));
			await settle(fixture);
			await userEvent.click(get(item));
			await settle(fixture);
			expect(find('dialog')).not.toBeNull();
			await expect.poll(() => find('menu')).toBeNull();
		}

		async function removeTrigger(fixture: ComponentFixture<{ show: { set(show: boolean): void } }>): Promise<void> {
			fixture.componentInstance.show.set(false);
			await settle(fixture);
		}

		it('should keep a dialog opened from a menu item open after the menu closes [ngdlg-140]', async () => {
			const fixture = TestBed.createComponent(MenuTriggerHost);
			await settle(fixture);
			await openMenuDialog(fixture, 'item');
			await settle(fixture);

			expect(openDialogs()).toBe(1);
			fixture.destroy();
		});

		it('should close a dialog opened from a menu item when the menu trigger is removed [ngdlg-141]', async () => {
			const fixture = TestBed.createComponent(MenuTriggerHost);
			await settle(fixture);
			await openMenuDialog(fixture, 'item');
			expect(openDialogs()).toBe(1);

			await removeTrigger(fixture);

			expect(openDialogs()).toBe(0);
			await expect.poll(() => find('dialog')).toBeNull();
			fixture.destroy();
		});

		it('should follow the menu trigger when the item is a component host [ngdlg-142]', async () => {
			const fixture = TestBed.createComponent(MenuTriggerHost);
			await settle(fixture);
			await openMenuDialog(fixture, 'component-item');
			await settle(fixture);

			expect(openDialogs()).toBe(1);

			await removeTrigger(fixture);

			expect(openDialogs()).toBe(0);
			fixture.destroy();
		});

		it('should follow the root menu trigger from a submenu item [ngdlg-143]', async () => {
			const fixture = TestBed.createComponent(MenuTriggerHost);
			await settle(fixture);
			await userEvent.click(get('menu-trigger'));
			await settle(fixture);
			await userEvent.hover(get('submenu-trigger'));
			await expect.poll(() => find('submenu-item')).not.toBeNull();
			await settle(fixture);
			await userEvent.click(get('submenu-item'));
			await settle(fixture);
			expect(find('dialog')).not.toBeNull();
			await expect.poll(() => find('menu')).toBeNull();

			expect(openDialogs()).toBe(1);

			await removeTrigger(fixture);

			expect(openDialogs()).toBe(0);
			fixture.destroy();
		});

		it('should follow the popover trigger from inside a popover [ngdlg-144]', async () => {
			const fixture = TestBed.createComponent(PopoverTriggerHost);
			await settle(fixture);
			await userEvent.click(get('popover-trigger'));
			await settle(fixture);
			await userEvent.click(get('trigger'));
			await settle(fixture);
			expect(find('dialog')).not.toBeNull();

			fixture.componentInstance.popover().api.close();
			await settle(fixture);
			await expect.poll(() => find('popover')).toBeNull();

			expect(openDialogs()).toBe(1);

			await removeTrigger(fixture);

			expect(openDialogs()).toBe(0);
			fixture.destroy();
		});

		it('should not follow a trigger past the dialog it sits in [ngdlg-145]', async () => {
			const fixture = TestBed.createComponent(DialogFromMenuDialogHost);
			await settle(fixture);
			await userEvent.click(get('menu-trigger'));
			await settle(fixture);
			await userEvent.click(get('item'));
			await settle(fixture);
			await userEvent.click(get('nested-trigger'));
			await settle(fixture);
			expect(find('second')).not.toBeNull();

			await removeTrigger(fixture);

			expect(openDialogs()).toBe(1);
			expect(get('first').hasAttribute('data-open')).toBe(true);
			expect(find('second')).toBeNull();
			fixture.destroy();
		});
	},
);
