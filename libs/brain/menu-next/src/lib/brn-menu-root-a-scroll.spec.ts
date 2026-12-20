import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

function isScrollLocked(): boolean {
	return document.documentElement.style.overflow === 'hidden';
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="true">
			<button brnMenuTrigger data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem>Item 1</div>
				<div brnMenuItem>Item 2</div>
			</div>
		</div>
	`,
})
class ModalMenuHost {}

describe('BrnMenu root scroll locking by the way it opened', () => {
	let fixture: ComponentFixture<ModalMenuHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ModalMenuHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('should not apply scroll lock when opened via touch [menu-61]', async () => {
		const trigger = get('trigger');
		trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
		trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, detail: 1 }));
		trigger.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }));
		trigger.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, detail: 1 }));
		trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		await settle(fixture);

		expect(isScrollLocked()).toBe(false);
	});

	it('should apply scroll lock when opened via mouse [menu-62]', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		expect(isScrollLocked()).toBe(true);
	});
});
