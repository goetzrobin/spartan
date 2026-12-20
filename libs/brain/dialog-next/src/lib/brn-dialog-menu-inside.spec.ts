import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnContextMenuImports } from '@spartan-ng/brain/context-menu-next';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, BrnDialogService } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	selector: 'brn-dialog-menu-inside-nested',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '<p data-testid="nested">Nested</p>',
})
class Nested {}

@Component({
	imports: [BrnDialogImports, BrnMenuImports, BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p data-testid="page">Page</p>
		<div brnDialog (openChange)="changes.push('dialog:' + $event)">
			<button brnDialogTrigger data-testid="open-dialog">Open</button>
			<div
				brnDialogPopup
				*brnDialogPortal
				data-testid="dialog"
				style="position: fixed; top: 200px; left: 200px; width: 300px"
			>
				<p data-testid="description">Description</p>
				<div brnMenu [modal]="menuModal()">
					<button brnMenuTrigger data-testid="open-menu">Menu</button>
					<div brnMenuPopup *brnMenuPortal data-testid="menu" style="background: white">
						<button brnMenuItem data-testid="item">Item</button>
						<ng-container brnSubmenu>
							<button brnSubmenuTrigger data-testid="open-submenu">More</button>
							<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="background: white">
								<button brnMenuItem>Deep</button>
							</div>
						</ng-container>
						<div brnDialog [modal]="false" [disablePointerDismissal]="true">
							<button brnMenuItem brnDialogTrigger [closeOnClick]="false" data-testid="open-sticky">Details</button>
							<div brnDialogPopup *brnDialogPortal data-testid="sticky" style="position: fixed; top: 20px; right: 20px">
								<button data-testid="sticky-button">Action</button>
							</div>
						</div>
						<div data-testid="menu-shadow-host"></div>
					</div>
				</div>
				<div brnContextMenu>
					<button brnContextMenuTrigger data-testid="context-area">Area</button>
					<div brnMenuPopup *brnMenuPortal data-testid="context-menu" style="background: white">
						<button brnMenuItem data-testid="context-item">Copy</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class DialogMenuHost {
	public readonly menuModal = signal(true);
	public readonly changes: string[] = [];
}

@Component({
	imports: [BrnDialogImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu (openChange)="changes.push('menu:' + $event)">
			<button brnMenuTrigger data-testid="open-menu">Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="background: white">
				<div brnDialog (openChange)="changes.push('dialog:' + $event)">
					<button brnMenuItem brnDialogTrigger [closeOnClick]="false" data-testid="open-dialog">Open dialog</button>
					<div brnDialogPopup *brnDialogPortal data-testid="dialog" style="position: fixed; top: 200px; left: 200px">
						<button data-testid="inside">Inside</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class MenuDialogHost {
	public readonly changes: string[] = [];
}

const exposed = (element: Element) => element.closest('[inert], [aria-hidden="true"]') === null;
const focused = () => document.activeElement?.getAttribute('data-testid') ?? null;

describe('BrnDialog with a menu inside it', () => {
	let fixture: ComponentFixture<DialogMenuHost>;
	let host: DialogMenuHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(DialogMenuHost);
		host = fixture.componentInstance;
		await settle(fixture);
		await click('open-dialog');
		expect(get('dialog')).toBeTruthy();
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function click(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	async function pressCorner(): Promise<void> {
		await userEvent.click(document.body, { position: { x: 5, y: 5 } });
		await settle(fixture);
	}

	it('closes only a modal menu on a press outside it, then the dialog on the next press [dlg-29, ngdlg-107]', async () => {
		await click('open-menu');
		expect(get('menu')).toBeTruthy();

		await pressCorner();
		expect(find('menu')).toBeNull();
		expect(find('dialog')).not.toBeNull();

		await pressCorner();
		expect(find('dialog')).toBeNull();
		expect(host.changes).toEqual(['dialog:true', 'dialog:false']);
	});

	it('closes a menu on a press on the dialog outside it, and the dialog stays open [ngdlg-24]', async () => {
		host.menuModal.set(false);
		await settle(fixture);
		await click('open-menu');
		expect(get('menu')).toBeTruthy();

		await click('description');
		expect(find('menu')).toBeNull();
		expect(find('dialog')).not.toBeNull();
		expect(host.changes).toEqual(['dialog:true']);
	});

	it('gives focus back to the trigger of a mouse-opened menu inside the dialog on a press outside [ngdlg-108]', async () => {
		await click('open-menu');
		get('item').focus();
		expect(focused()).toBe('item');

		await pressCorner();
		expect(find('menu')).toBeNull();
		expect(find('dialog')).not.toBeNull();
		expect(focused()).toBe('open-menu');
	});

	it('gives focus back to the menu trigger from a field in a shadow root inside the menu [ngdlg-109]', async () => {
		await click('open-menu');
		const field = document.createElement('input');
		get('menu-shadow-host').attachShadow({ mode: 'open' }).appendChild(field);
		field.focus();

		await pressCorner();
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('open-menu');
	});

	it('gives focus back to the menu trigger from an overlay that closes along with the menu [ngdlg-110]', async () => {
		await click('open-menu');
		await click('open-sticky');
		expect(get('menu')).toBeTruthy();
		get('sticky-button').focus();
		expect(focused()).toBe('sticky-button');

		await pressCorner();
		expect(find('menu')).toBeNull();
		expect(find('sticky')).toBeNull();
		expect(find('dialog')).not.toBeNull();
		expect(focused()).toBe('open-menu');
	});

	it('gives focus back to the context menu trigger on a press outside, and the dialog stays open [ngdlg-111]', async () => {
		await userEvent.click(get('context-area'), { button: 'right' });
		await settle(fixture);
		get('context-item').focus();
		expect(focused()).toBe('context-item');

		await pressCorner();
		expect(find('context-menu')).toBeNull();
		expect(find('dialog')).not.toBeNull();
		expect(focused()).toBe('context-area');
	});

	it('puts a menu and submenu out of reach with their dialog under another modal dialog, and gives them back when it closes [ngdlg-104]', async () => {
		await click('open-menu');
		await userEvent.hover(get('open-submenu'));
		await expect.poll(() => find('submenu')).not.toBeNull();
		await settle(fixture);
		const menu = get('menu');
		const submenu = get('submenu');

		const nested = TestBed.inject(BrnDialogService).open(Nested);
		await settle(fixture);
		expect(get('nested')).toBeTruthy();
		expect(exposed(get('dialog'))).toBe(false);
		expect(exposed(menu)).toBe(false);
		expect(exposed(submenu)).toBe(false);

		nested.close();
		await settle(fixture);
		expect(find('nested')).toBeNull();
		expect(exposed(menu)).toBe(true);
		expect(exposed(submenu)).toBe(true);
		expect(exposed(get('page'))).toBe(false);
	});
});

describe('BrnDialog opened from a menu item that stays open', () => {
	it('closes only the dialog on Escape and leaves the menu open [dlg-31]', async () => {
		const fixture = TestBed.createComponent(MenuDialogHost);
		await settle(fixture);
		await userEvent.click(get('open-menu'));
		await settle(fixture);
		await userEvent.click(get('open-dialog'));
		await settle(fixture);
		expect(get('dialog')).toBeTruthy();

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('dialog')).toBeNull();
		expect(get('menu')).toBeTruthy();
		expect(fixture.componentInstance.changes).toEqual(['menu:true', 'dialog:true', 'dialog:false']);
		fixture.destroy();
	});
});
