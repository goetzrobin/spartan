import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="open()" keepMounted (openChangeDetails)="onRootChange($event)">
			<button brnMenuTrigger>Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<ng-container
					brnSubmenu
					keepMounted
					[open]="open() && !submenuClosed()"
					(openChangeDetails)="onSubmenuChange($event)"
				>
					<div brnSubmenuTrigger data-testid="submenu-trigger">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu"></div>
				</ng-container>
			</div>
		</div>
	`,
})
class SameUpdateHost {
	public readonly open = signal(false);
	public readonly submenuClosed = signal(false);
	public readonly cancelRootEscape = signal(false);
	public readonly submenuChanges: BrnPopoverChangeDetails[] = [];

	public onRootChange(details: BrnPopoverChangeDetails): void {
		if (this.cancelRootEscape() && details.reason === 'escape-key') details.cancel();
	}

	public onSubmenuChange(details: BrnPopoverChangeDetails): void {
		this.submenuChanges.push(details);
		this.submenuClosed.set(!details.open);
	}
}

describe('BrnMenu when a submenu opens in the same update as its root', () => {
	let fixture: ComponentFixture<SameUpdateHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SameUpdateHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openBothAndBlur(): Promise<void> {
		fixture.componentInstance.open.set(true);
		await until(fixture, () => expect(get('submenu').hasAttribute('data-open')).toBe(true));
		const focused = document.activeElement;
		if (focused instanceof HTMLElement) focused.blur();
		expect(document.activeElement).toBe(document.body);
	}

	it('requests the submenu dismissal on Escape from the body [menu-88]', async () => {
		await openBothAndBlur();
		await userEvent.keyboard('[Escape]');
		await settle(fixture);

		const changes = fixture.componentInstance.submenuChanges;
		expect(changes.map((change) => [change.open, change.reason])).toEqual([[false, 'escape-key']]);
	});

	it('closes the submenu on Escape from the body when the root cancels its dismissal [menu-89]', async () => {
		fixture.componentInstance.cancelRootEscape.set(true);
		await openBothAndBlur();
		await userEvent.keyboard('[Escape]');
		await settle(fixture);

		expect(get('submenu').hasAttribute('data-open')).toBe(false);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	});
});
