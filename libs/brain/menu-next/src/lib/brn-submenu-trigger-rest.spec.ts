import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { find, get, pointer, settle, until, wait } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="more" [delay]="10">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<div brnMenuItem>Nested</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class RestingPointerHost {}

describe('BrnSubmenuTrigger under a resting pointer', () => {
	it('does not open under a pointer resting over it after a keyboard open, until the pointer moves [menu-795]', async () => {
		const fixture = TestBed.createComponent(RestingPointerHost);
		await settle(fixture);
		const trigger = get('trigger');
		trigger.focus();
		trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
		await until(fixture, () => expect(find('more')).not.toBeNull());
		const more = get('more');

		more.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await wait(50);
		await settle(fixture);
		expect(find('submenu')).toBeNull();

		pointer('pointermove', more);
		await until(fixture, () => expect(find('submenu')).not.toBeNull());
		fixture.destroy();
	});
});
