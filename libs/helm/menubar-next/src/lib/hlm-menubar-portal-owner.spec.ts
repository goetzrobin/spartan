import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmMenubarImports } from '../index';

@Component({
	imports: [HlmMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-menubar>
			<ng-container hlmMenubarMenu>
				<button hlmMenubarTrigger data-testid="trigger">File</button>
				<hlm-menubar-content *hlmMenubarPortal data-testid="menu">
					<ng-container hlmMenubarSub>
						<button hlmMenubarSubTrigger data-testid="sub-trigger">More</button>
						<hlm-menubar-sub-content *hlmMenubarPortal data-testid="submenu">
							<button hlmMenubarItem>Sub item</button>
						</hlm-menubar-sub-content>
					</ng-container>
				</hlm-menubar-content>
			</ng-container>
		</hlm-menubar>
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

describe('HlmMenubar portal ownership', () => {
	it('owns the menu portal with a group inside the menubar, and a submenu portal with a group inside the menu', async () => {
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
		expect(menuOwner?.getAttribute('role')).toBe('group');
		expect(menuOwner?.closest('[role="menubar"]')).not.toBeNull();
		expect(submenuOwner?.getAttribute('role')).toBe('group');
		expect(submenuOwner?.closest('[role="menu"]')).toBe(get('menu'));
		fixture.destroy();
	});
});
