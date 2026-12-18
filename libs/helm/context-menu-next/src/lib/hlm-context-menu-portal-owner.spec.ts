import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmContextMenuImports } from '../index';

@Component({
	imports: [HlmContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmContextMenu>
			<div
				hlmContextMenuTrigger
				data-testid="area"
				style="position: fixed; top: 0; left: 0; width: 100px; height: 40px"
			>
				Area
			</div>
			<hlm-context-menu-content *hlmContextMenuPortal data-testid="menu">
				<ng-container hlmContextMenuSub>
					<button hlmContextMenuSubTrigger data-testid="sub-trigger">More</button>
					<hlm-context-menu-sub-content *hlmContextMenuPortal data-testid="submenu">
						<button hlmContextMenuItem>Sub item</button>
					</hlm-context-menu-sub-content>
				</ng-container>
			</hlm-context-menu-content>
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

describe('HlmContextMenu portal ownership', () => {
	it('leaves the menu portal unowned, and owns a submenu portal with a group inside the menu', async () => {
		const fixture = TestBed.createComponent(PortalOwnerHost);
		fixture.detectChanges();
		get('area').dispatchEvent(
			new MouseEvent('contextmenu', { clientX: 10, clientY: 10, button: 2, bubbles: true, cancelable: true }),
		);
		await until(fixture, () => expect(document.querySelector('[data-testid="menu"]')).not.toBeNull());
		get('sub-trigger').focus();
		document.activeElement?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
		);
		await until(fixture, () => expect(document.querySelector('[data-testid="submenu"]')).not.toBeNull());

		const menuOwner = ownerOf(get('menu'));
		const submenuOwner = ownerOf(get('submenu'));
		expect(menuOwner).toBeNull();
		expect(submenuOwner?.getAttribute('role')).toBe('group');
		expect(submenuOwner?.closest('[role="menu"]')).toBe(get('menu'));
		fixture.destroy();
	});
});
