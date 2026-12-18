import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, pointer, settle, until } from './brn-menu-testing.test';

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
});
