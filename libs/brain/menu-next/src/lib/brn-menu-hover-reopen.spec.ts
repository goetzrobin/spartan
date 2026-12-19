import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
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

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger openOnHover [delay]="150" data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="item-2">Item</button>
			</div>
		</div>
	`,
})
class DelayedHoverMenuHost {}

describe('BrnMenu focus on close after a press joins a pending hover open', () => {
	it('keeps a trigger press that joins an open already scheduled by a hover [ngmenu-68]', async () => {
		const fixture = TestBed.createComponent(DelayedHoverMenuHost);
		await settle(fixture);
		const trigger = get('trigger');
		(document.activeElement as HTMLElement | null)?.blur();

		trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
		});

		await userEvent.click(get('item-2'));
		await until(fixture, () => {
			expect(find('menu')).toBeNull();
		});

		expect(document.activeElement).toBe(trigger);
		fixture.destroy();
	});
});
