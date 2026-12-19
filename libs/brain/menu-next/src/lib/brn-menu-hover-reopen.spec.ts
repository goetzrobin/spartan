import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger openOnHover data-testid="trigger">Hover Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="item-1">Item 1</button>
			</div>
		</div>
	`,
})
class HoverMenuHost {}

describe('BrnMenu that opens on hover', () => {
	it('resets the pointer tracking when the menu closes through an item click [ngmenu-206]', async () => {
		const fixture = TestBed.createComponent(HoverMenuHost);
		await settle(fixture);
		const trigger = get('trigger');

		trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
			expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		});
		get('menu').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture);

		get('item-1').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await until(fixture, () => {
			expect(trigger.hasAttribute('data-popup-open')).toBe(false);
		});

		trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
			expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		});
		trigger.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));

		await until(fixture, () => {
			expect(trigger.hasAttribute('data-popup-open')).toBe(false);
			expect(find('menu')).toBeNull();
		});
		fixture.destroy();
	});
});
