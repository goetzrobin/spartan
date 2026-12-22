import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

const CLOSE_DELAY = 600;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger" openOnHover [delay]="0" [closeDelay]="600">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="submenu-trigger" [delay]="0" [closeDelay]="600">Item 2</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<div brnMenuItem data-testid="item-2_1">Item 2.1</div>
					</div>
				</ng-container>
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class NestedReturnHost {}

describe('BrnMenu opened by hover, with the pointer coming back to its submenu', () => {
	it('stays open when the pointer slips from the submenu to the page and comes back in time, and closes when it stays away', async () => {
		const fixture = TestBed.createComponent(NestedReturnHost);
		await settle(fixture);
		await userEvent.hover(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		await userEvent.hover(get('item-1'));
		await userEvent.hover(get('submenu-trigger'));
		await until(fixture, () => expect(find('submenu')).not.toBeNull());
		await userEvent.hover(get('item-2_1'));

		await userEvent.hover(get('after'));
		await userEvent.hover(get('item-2_1'));
		await settle(fixture, CLOSE_DELAY * 1.5);
		expect(find('menu')).not.toBeNull();
		expect(find('submenu')).not.toBeNull();

		await userEvent.hover(get('after'));
		await until(fixture, () => expect(find('menu')).toBeNull());
		expect(find('submenu')).toBeNull();
		fixture.destroy();
	});
});
