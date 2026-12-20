import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
				<ng-container brnSubmenu keepMounted>
					<div brnSubmenuTrigger data-testid="submenu-trigger">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu-popup">
						<div brnMenuItem>Sub item</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class KeptSubmenuHost {}

describe('BrnMenu data-instant of a submenu closed with the keyboard', () => {
	let fixture: ComponentFixture<KeptSubmenuHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(KeptSubmenuHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('is "dismiss" when a submenu is closed with an arrow key [menu-444]', async () => {
		await userEvent.click(get('trigger'));
		await settle(fixture);
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(focused()).toBe('submenu-trigger');
		});

		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(get('submenu-popup').hasAttribute('data-open')).toBe(true);
		});
		expect(get('submenu-popup').getAttribute('data-instant')).toBe('click');

		await userEvent.keyboard('{ArrowLeft}');

		await until(fixture, () => {
			expect(get('submenu-popup').hasAttribute('data-closed')).toBe(true);
		});
		expect(get('submenu-popup').getAttribute('data-instant')).toBe('dismiss');
	});
});
