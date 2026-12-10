import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, createBrnDialogHandle } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports, BrnMenuImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="menu-trigger">Menu</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<button brnMenuItem brnDialogTrigger [handle]="handle" data-testid="item">Delete</button>
				<button brnMenuItem brnDialogTrigger [handle]="handle" [closeOnClick]="false" data-testid="kept-item">
					Rename
				</button>
			</div>
		</div>
		<div brnDialog [handle]="handle">
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				<div brnPopover>
					<button brnPopoverTrigger data-testid="popover-trigger">Open popover</button>
					<div brnPopoverContent *brnPopoverPortal data-testid="popover">
						<button brnDialogClose data-testid="close-all">Close all</button>
					</div>
				</div>
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class MenuDialogHost {
	public readonly handle = createBrnDialogHandle();
}

describe('BrnDialog opened from a menu', () => {
	let fixture: ComponentFixture<MenuDialogHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(MenuDialogHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function click(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	const focused = () => document.activeElement?.getAttribute('data-testid') ?? null;

	it('keeps the page scroll locked from the menu to the dialog, and frees it when the dialog closes [ngdlg-117]', async () => {
		const root = document.documentElement;
		await click('menu-trigger');
		expect(root.style.overflow).toBe('hidden');

		await click('item');
		expect(get('dialog')).toBeTruthy();
		expect(find('menu')).toBeNull();
		expect(root.style.overflow).toBe('hidden');

		await click('close');
		expect(find('dialog')).toBeNull();
		expect(root.style.overflow).toBe('');
	});

	it('gives focus to the item that opened the dialog while its menu stays open [ngdlg-120]', async () => {
		await click('menu-trigger');
		await click('kept-item');
		expect(get('dialog')).toBeTruthy();
		expect(get('menu')).toBeTruthy();
		const triggerFocus: Event[] = [];
		get('menu-trigger').addEventListener('focus', (event) => triggerFocus.push(event));

		await click('close');
		expect(find('dialog')).toBeNull();
		expect(focused()).toBe('kept-item');
		expect(triggerFocus).toHaveLength(0);
	});

	it('closes the dialog, and a popover open in it, from a Close part inside the popover', async () => {
		await click('menu-trigger');
		await click('item');
		await click('popover-trigger');
		expect(get('popover')).toBeTruthy();

		await click('close-all');
		expect(find('popover')).toBeNull();
		expect(find('dialog')).toBeNull();
	});
});
