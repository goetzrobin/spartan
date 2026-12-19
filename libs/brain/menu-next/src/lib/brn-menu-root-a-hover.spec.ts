import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { centre, find, get, pointer, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu defaultOpen>
			<button brnMenuTrigger data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<div brnMenuItem data-testid="item-2">Item 2</div>
				<div brnMenuItem data-testid="item-3" disabled>Item 3</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="submenu-trigger" [delay]="0" [closeDelay]="0">Item 4</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<div brnMenuItem data-testid="item-4_1">Item 4.1</div>
						<div brnMenuItem data-testid="item-4_2">Item 4.2</div>
					</div>
				</ng-container>
				<div brnMenuItem data-testid="item-5">Item 5</div>
			</div>
		</div>
	`,
})
class TestMenuHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger" openOnHover [delay]="0">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem>Item 1</div>
			</div>
		</div>
	`,
})
class HoverTriggerHost {}

describe('BrnMenu root submenu hover', () => {
	it('does not clear body pointer-events styles when closing a scoped submenu [menu-70]', async () => {
		const fixture = TestBed.createComponent(TestMenuHost);
		await settle(fixture);
		await userEvent.hover(get('submenu-trigger'));
		await until(fixture, () => expect(find('submenu')).not.toBeNull());

		const previousBodyPointerEvents = document.body.style.pointerEvents;
		try {
			document.body.style.pointerEvents = 'none';
			pointer('pointermove', get('item-2'));
			await until(fixture, () => expect(find('submenu')).toBeNull());
			expect(document.body.style.pointerEvents).toBe('none');
		} finally {
			document.body.style.pointerEvents = previousBodyPointerEvents;
			fixture.destroy();
		}
	});

	it('does not focus the trigger when it closes because the pointer left [menu-790]', async () => {
		const fixture = TestBed.createComponent(HoverTriggerHost);
		await settle(fixture);
		const trigger = get('trigger');

		pointer('pointerenter', trigger, centre(trigger), document.body);
		pointer('pointermove', trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		expect(document.activeElement).not.toBe(trigger);

		pointer('pointerleave', trigger, { x: 0, y: 0 }, document.body);
		await until(fixture, () => expect(find('menu')).toBeNull());
		await settle(fixture);

		expect(document.activeElement).not.toBe(trigger);
		fixture.destroy();
	});
});
