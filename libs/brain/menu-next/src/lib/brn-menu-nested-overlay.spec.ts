import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger" openOnHover [delay]="0" [closeDelay]="100">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<div brnPopover [modal]="false">
					<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="1200" data-testid="popover-trigger">
						About
					</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="popover"><p data-testid="inside">Inside</p></div>
				</div>
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class PopoverInMenuHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger" openOnHover [delay]="0" [closeDelay]="100">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="submenu-trigger" [delay]="0" [closeDelay]="5000">Item 2</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<div brnMenuItem data-testid="item-2_1">Item 2.1</div>
					</div>
				</ng-container>
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class SubmenuInMenuHost {}

describe('BrnMenu opened by hover, with an overlay that hover opened inside it', () => {
	it('waits for a popover and closes right after it, as Base UI does (MenuPopup.mjs:101, useHoverPopupInteraction.mjs:61-65)', async () => {
		const fixture = TestBed.createComponent(PopoverInMenuHost);
		await settle(fixture);
		await userEvent.hover(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		await userEvent.hover(get('popover-trigger'));
		await until(fixture, () => expect(find('popover')).not.toBeNull());
		await userEvent.hover(get('inside'));
		await userEvent.hover(get('after'));
		await settle(fixture, 400);
		expect([find('menu') !== null, find('popover') !== null]).toEqual([true, true]);
		await until(fixture, () => expect(find('popover')).toBeNull());
		await until(fixture, () => expect(find('menu')).toBeNull());
		fixture.destroy();
	});

	it('does not wait for a submenu, unlike Base UI (same lines): both close after the close delay of the menu', async () => {
		const fixture = TestBed.createComponent(SubmenuInMenuHost);
		await settle(fixture);
		await userEvent.hover(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		await userEvent.hover(get('submenu-trigger'));
		await until(fixture, () => expect(find('submenu')).not.toBeNull());
		await userEvent.hover(get('item-2_1'));
		await userEvent.hover(get('after'));
		await settle(fixture, 900);
		expect([find('menu') !== null, find('submenu') !== null]).toEqual([false, false]);
		fixture.destroy();
	});
});
