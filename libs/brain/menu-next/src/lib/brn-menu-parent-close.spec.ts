import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnMenuImports } from '../index';
import { find, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="open()" [keepMounted]="true" [modal]="false">
			<button brnMenuTrigger>Open</button>
			<div brnMenuPopup *brnMenuPortal style="min-width: 120px">
				<ng-container brnSubmenu [defaultOpen]="true" (openChangeDetails)="submenuChanges.push($event)">
					<div brnSubmenuTrigger>More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu-popup" style="min-width: 120px">
						<div brnMenuItem>Nested</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class ControlledParentHost {
	public readonly open = signal(true);
	public readonly submenuChanges: BrnPopoverChangeDetails[] = [];
}

describe('BrnSubmenu under a parent that closes', () => {
	it('closes an open submenu with a sibling reason when its controlled parent closes [menu-472]', async () => {
		const fixture = TestBed.createComponent(ControlledParentHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		await until(fixture, () => {
			expect(find('submenu-popup')).not.toBeNull();
		});

		host.open.set(false);

		await until(fixture, () => {
			expect(host.submenuChanges.at(-1)?.open).toBe(false);
		});
		expect(host.submenuChanges.at(-1)?.reason).toBe('sibling-open');
		fixture.destroy();
	});
});
