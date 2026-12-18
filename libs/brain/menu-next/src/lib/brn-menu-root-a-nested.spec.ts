import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu (openChangeDetails)="changes.push($event)">
			<button brnMenuTrigger id="custom-trigger" data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<div brnMenuItem data-testid="item-2">Item 2</div>
				<div brnMenuItem data-testid="item-3" disabled>Item 3</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="submenu-trigger" [openOnHover]="false">Item 4</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<div brnMenuItem data-testid="item-4_1">Item 4.1</div>
						<div brnMenuItem data-testid="item-4_2">Item 4.2</div>
					</div>
				</ng-container>
				<div brnMenuItem data-testid="item-5">Item 5</div>
			</div>
		</div>
	`,
})
class TestMenuHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

function portalOf(element: HTMLElement): HTMLElement | null {
	return element.closest<HTMLElement>('[data-brn-popover-positioner]');
}

describe('BrnMenu root nested menus', () => {
	let fixture: ComponentFixture<TestMenuHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(TestMenuHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openSubmenu(): Promise<{ menu: HTMLElement; submenu: HTMLElement }> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		await userEvent.click(get('submenu-trigger'));
		await until(fixture, () => expect(find('submenu')).not.toBeNull());
		return { menu: get('menu'), submenu: get('submenu') };
	}

	it('renders root menu portal ownership without an accessibility role [menu-32]', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		const menuPortalId = portalOf(get('menu'))?.id ?? '';
		const owner = document.querySelector('span[aria-owns]');

		expect(menuPortalId).not.toBe('');
		expect(owner?.getAttribute('aria-owns')).toBe(menuPortalId);
		expect(owner?.hasAttribute('role')).toBe(false);
	});

	it('renders submenu portal ownership as an allowed menu child [menu-33]', async () => {
		const { menu, submenu } = await openSubmenu();
		const submenuPortalId = portalOf(submenu)?.id ?? '';
		const owner = menu.querySelector('span[aria-owns]');

		expect(submenuPortalId).not.toBe('');
		expect(owner?.getAttribute('role')).toBe('group');
		expect(owner?.getAttribute('aria-owns')).toBe(submenuPortalId);
		expect(get('submenu-trigger').hasAttribute('aria-owns')).toBe(false);
	});

	it('keeps the root menu open when a submenu opens and the trigger `render` element has a custom id [menu-34]', async () => {
		expect(get('trigger').id).toBe('custom-trigger');
		await openSubmenu();
		const host = fixture.componentInstance;

		expect(find('menu')).not.toBeNull();
		expect(host.changes.some((change) => !change.open && change.reason === 'sibling-open')).toBe(false);
	});
});
