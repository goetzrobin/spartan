import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnAlertDialogImports } from '@spartan-ng/brain/alert-dialog-next';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { pressWithScreenReader } from './brn-menu-root-a-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports, BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Playlist</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="delete" (click)="dialogOpen.set(true)">Delete</div>
			</div>
		</div>
		<ng-container brnAlertDialog [open]="dialogOpen()" (openChange)="dialogOpen.set($event)">
			<div brnAlertDialogPopup *brnAlertDialogPortal data-testid="alert-dialog">
				<button brnAlertDialogClose data-testid="cancel">Cancel</button>
			</div>
		</ng-container>
	`,
})
class ScreenReaderDialogHost {
	public readonly dialogOpen = signal(false);
}

@Component({
	imports: [BrnMenuImports, BrnDialogImports, BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="menu-trigger">Open Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu-popup">
				<div brnMenuItem>Item 1</div>
				<ng-container brnDialog>
					<button brnMenuItem brnDialogTrigger [closeOnClick]="false" data-testid="dialog-trigger">Open Dialog</button>
					<div brnDialogPopup *brnDialogPortal data-testid="dialog-popup">
						<button data-testid="dialog-button">Dialog Button</button>
					</div>
				</ng-container>
				<ng-container brnDialog>
					<div brnMenuItem brnDialogTrigger [closeOnClick]="false" data-testid="div-dialog-trigger">Open Dialog</div>
					<div brnDialogPopup *brnDialogPortal data-testid="div-dialog-popup">
						<button brnDialogClose data-testid="dialog-close">Close</button>
					</div>
				</ng-container>
				<ng-container brnAlertDialog>
					<button brnMenuItem brnAlertDialogTrigger [closeOnClick]="false" data-testid="alert-dialog-trigger">
						Open Alert Dialog
					</button>
					<div brnAlertDialogPopup *brnAlertDialogPortal data-testid="alert-dialog-popup">
						<button brnAlertDialogClose data-testid="alert-dialog-close">Close</button>
					</div>
				</ng-container>
				<div brnMenuItem>Item 2</div>
			</div>
		</div>
	`,
})
class NestedDialogsHost {}

function leaveWithMouse(element: Element): void {
	element.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: document.body }));
}

describe('BrnMenu root with a dialog opened by an item', () => {
	it('returns focus to the trigger from an alert dialog opened by an item after a screen reader press [menu-6]', async () => {
		const fixture = TestBed.createComponent(ScreenReaderDialogHost);
		await settle(fixture);
		const trigger = get('trigger');
		get('before').focus();

		pressWithScreenReader(trigger);
		await until(fixture, () => expect(focused()).toBe('delete'));

		pressWithScreenReader(get('delete'));
		await until(fixture, () => expect(focused()).toBe('cancel'));

		pressWithScreenReader(get('cancel'));
		await until(fixture, () => expect(document.activeElement).toBe(trigger));
		fixture.destroy();
	});
});

describe('BrnMenu root with nested popups', () => {
	let fixture: ComponentFixture<NestedDialogsHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(NestedDialogsHost);
		await settle(fixture);
		await userEvent.click(get('menu-trigger'));
		await until(fixture, () => expect(find('menu-popup')).not.toBeNull());
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps the menu and dialog open when pressing Shift+Tab inside a nested dialog [menu-39]', async () => {
		await userEvent.click(get('dialog-trigger'));
		await until(fixture, () => expect(find('dialog-popup')).not.toBeNull());

		const dialogButton = get('dialog-button');
		dialogButton.focus();
		await until(fixture, () => expect(document.activeElement).toBe(dialogButton));

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await settle(fixture);

		expect(find('menu-popup')).not.toBeNull();
		expect(find('dialog-popup')).not.toBeNull();
	});

	it('keeps focus in a nested alert dialog popup when the pointer leaves the triggering menu item [menu-40]', async () => {
		const alertDialogTrigger = get('alert-dialog-trigger');
		await userEvent.click(alertDialogTrigger);
		const menuPopup = get('menu-popup');
		await until(fixture, () => expect(find('alert-dialog-popup')).not.toBeNull());
		const alertDialogPopup = get('alert-dialog-popup');
		await until(fixture, () => expect(alertDialogPopup.contains(document.activeElement)).toBe(true));

		leaveWithMouse(alertDialogTrigger);

		await settle(fixture);
		expect(alertDialogPopup.contains(document.activeElement)).toBe(true);
		expect(menuPopup.contains(document.activeElement)).toBe(false);
	});

	it('keeps pending focus in a nested dialog when the pointer leaves the triggering menu item [menu-41]', async () => {
		const dialogTrigger = get('div-dialog-trigger');
		dialogTrigger.focus();
		dialogTrigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
		await Promise.resolve();
		leaveWithMouse(dialogTrigger);
		expect(focused()).not.toBe('dialog-close');

		await until(fixture, () => expect(focused()).toBe('dialog-close'));
		expect(get('menu-popup').contains(document.activeElement)).toBe(false);
	});
});
