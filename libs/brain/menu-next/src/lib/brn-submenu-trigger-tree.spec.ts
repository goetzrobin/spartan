import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, pointer, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnPopoverImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover (openChange)="changes.push('popover:' + $event)">
			<button brnPopoverTrigger data-testid="popover-trigger">Settings</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popover" style="width: 200px; height: 80px">
				<div brnMenu [modal]="false" (openChange)="changes.push('menu:' + $event)">
					<button brnMenuTrigger data-testid="trigger">Actions</button>
					<div brnMenuPopup *brnMenuPortal data-testid="menu" style="min-width: 120px">
						<ng-container brnSubmenu (openChange)="changes.push('submenu:' + $event)">
							<div brnSubmenuTrigger data-testid="more">More</div>
							<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="min-width: 120px; padding: 8px">
								<div brnMenuItem data-testid="alpha">Alpha</div>
							</div>
						</ng-container>
					</div>
				</div>
			</div>
		</div>
		<button data-testid="outside" style="position: fixed; right: 0; bottom: 0">Outside</button>
	`,
})
class MenuInPopoverHost {
	public readonly changes: string[] = [];
}

describe('BrnSubmenu of a menu inside a popover', () => {
	let fixture: ComponentFixture<MenuInPopoverHost>;
	let host: MenuInPopoverHost;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(MenuInPopoverHost);
		host = fixture.componentInstance;
		await settle(fixture);
		await userEvent.click(get('popover-trigger'));
		await until(fixture, () => {
			expect(find('trigger')).not.toBeNull();
		});
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(focused()).toBe('more');
		});
		await userEvent.keyboard('{ArrowRight}');
		await until(fixture, () => {
			expect(focused()).toBe('alpha');
		});
		host.changes.length = 0;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('counts a press inside the submenu as inside the popover and the menu, and an outside press closes all three [menu-748]', async () => {
		pointer('pointerdown', get('submenu'), {
			x: get('submenu').getBoundingClientRect().left + 2,
			y: get('submenu').getBoundingClientRect().top + 2,
		});
		get('submenu').click();
		await settle(fixture, 30);
		expect(find('submenu')).not.toBeNull();
		expect(find('menu')).not.toBeNull();
		expect(find('popover')).not.toBeNull();
		expect(host.changes).toEqual([]);

		await userEvent.click(get('outside'));
		await until(fixture, () => {
			expect(find('popover')).toBeNull();
		});
		expect(find('submenu')).toBeNull();
		expect(find('menu')).toBeNull();
		expect(host.changes).toEqual(['submenu:false', 'menu:false', 'popover:false']);
	});

	it('closes only the submenu on Escape inside it, leaving the menu and the popover open [menu-748]', async () => {
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(find('submenu')).toBeNull();
		});
		expect(find('menu')).not.toBeNull();
		expect(find('popover')).not.toBeNull();
		expect(focused()).toBe('more');
		expect(host.changes).toEqual(['submenu:false']);
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" (openChange)="changes.push('root:' + $event)">
			<button brnMenuTrigger data-testid="trigger">File</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="min-width: 120px">
				<ng-container brnSubmenu (openChange)="changes.push('share:' + $event)">
					<div brnSubmenuTrigger data-testid="share">Share</div>
					<div brnMenuPopup *brnMenuPortal data-testid="share-menu" style="min-width: 120px">
						<div brnMenuItem data-testid="mail">Mail</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class OutputsHost {
	public readonly changes: string[] = [];
}

describe('BrnSubmenu outputs', () => {
	it('emits openChange(false) from a submenu the pointer opened when an item in it closes the menu [ng-1]', async () => {
		await page.viewport(1000, 700);
		const fixture = TestBed.createComponent(OutputsHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('share')).not.toBeNull();
		});
		await userEvent.hover(get('share'));
		await until(fixture, () => {
			expect(find('share-menu')).not.toBeNull();
		});
		expect(host.changes).toEqual(['root:true', 'share:true']);

		await userEvent.click(get('mail'));
		await until(fixture, () => {
			expect(find('menu')).toBeNull();
		});
		expect(find('share-menu')).toBeNull();
		expect(host.changes).toEqual(['root:true', 'share:true', 'share:false', 'root:false']);
		fixture.destroy();
	});
});
