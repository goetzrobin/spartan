import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmDropdownMenuImports } from '../index';

@Component({
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmDropdownMenu [modal]="false">
			<button hlmDropdownMenuTrigger data-testid="trigger">Open</button>
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal data-testid="menu">
				<ng-container hlmDropdownMenuSub>
					<button hlmDropdownMenuSubTrigger data-testid="sub-trigger">More</button>
					<hlm-dropdown-menu-sub-content *hlmDropdownMenuPortal data-testid="submenu">
						<button hlmDropdownMenuItem>Sub item</button>
					</hlm-dropdown-menu-sub-content>
				</ng-container>
			</hlm-dropdown-menu-content>
		</ng-container>
	`,
})
class PortalOwnerHost {}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

function ownerOf(popup: HTMLElement): Element | null {
	const portal = popup.closest('[data-brn-popover-positioner]');
	return portal === null || portal.id === '' ? null : document.querySelector(`span[aria-owns="${portal.id}"]`);
}

async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	await vi.waitFor(async () => {
		fixture.detectChanges();
		await fixture.whenStable();
		check();
	});
}

describe('HlmDropdownMenu portal ownership', () => {
	it('owns the menu portal with a span without a role, and a submenu portal with a group inside the menu [menu-32, menu-33]', async () => {
		const fixture = TestBed.createComponent(PortalOwnerHost);
		fixture.detectChanges();
		get('trigger').focus();
		document.activeElement?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
		);
		await until(fixture, () => expect(document.activeElement).toBe(get('sub-trigger')));
		document.activeElement?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
		);
		await until(fixture, () => expect(document.querySelector('[data-testid="submenu"]')).not.toBeNull());

		const menuOwner = ownerOf(get('menu'));
		const submenuOwner = ownerOf(get('submenu'));
		expect(menuOwner?.hasAttribute('role')).toBe(false);
		expect(submenuOwner?.getAttribute('role')).toBe('group');
		expect(submenuOwner?.closest('[role="menu"]')).toBe(get('menu'));
		fixture.destroy();
	});
});
