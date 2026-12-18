import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { get, settle } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false">
			<button brnMenuTrigger [id]="triggerId()" data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<ng-container brnSubmenu [open]="true">
					<div brnSubmenuTrigger [id]="submenuTriggerId()" data-testid="submenu-trigger">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<div brnMenuItem>Nested</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class OpenRenameHost {
	public readonly triggerId = signal('trigger-a');
	public readonly submenuTriggerId = signal('submenu-trigger-a');
}

describe('BrnMenu trigger id changes while open', () => {
	let fixture: ComponentFixture<OpenRenameHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(OpenRenameHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps the same node when the `id` prop changes while the menu is open [menu-581]', async () => {
		const node = get('trigger');
		expect(get('menu').getAttribute('aria-labelledby')).toBe('trigger-a');

		fixture.componentInstance.triggerId.set('trigger-b');
		await settle(fixture);
		expect(get('trigger')).toBe(node);
		expect(node.id).toBe('trigger-b');
		expect(node.hasAttribute('data-popup-open')).toBe(true);
		expect(node.getAttribute('aria-controls')).toBe(get('menu').id);
		expect(get('menu').getAttribute('aria-labelledby')).toBe('trigger-b');
	});

	it('renames a submenu trigger whose `id` changes while its submenu is open', async () => {
		const node = get('submenu-trigger');
		expect(get('submenu').getAttribute('aria-labelledby')).toBe('submenu-trigger-a');

		fixture.componentInstance.submenuTriggerId.set('submenu-trigger-b');
		await settle(fixture);
		expect(get('submenu-trigger')).toBe(node);
		expect(node.id).toBe('submenu-trigger-b');
		expect(node.hasAttribute('data-popup-open')).toBe(true);
		expect(node.getAttribute('aria-controls')).toBe(get('submenu').id);
		expect(get('submenu').getAttribute('aria-labelledby')).toBe('submenu-trigger-b');
	});
});
