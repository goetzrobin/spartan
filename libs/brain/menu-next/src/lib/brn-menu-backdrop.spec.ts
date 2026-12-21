import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (controlled()) {
			<div brnMenu [open]="true" [modal]="false">
				<div brnMenuBackdrop data-testid="backdrop"></div>
				<div brnMenuPopup *brnMenuPortal data-testid="menu"><div brnMenuItem>Item</div></div>
			</div>
		} @else {
			<div brnMenu [defaultOpen]="true" [modal]="false">
				<div brnMenuBackdrop data-testid="backdrop"></div>
				<div brnMenuPopup *brnMenuPortal data-testid="menu"><div brnMenuItem>Item</div></div>
			</div>
		}
	`,
})
class InitiallyOpenHost {
	public readonly controlled = input(false);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger" [openOnHover]="hover()" [delay]="0">Open</button>
			<div brnMenuBackdrop data-testid="backdrop"></div>
			<div brnMenuPopup *brnMenuPortal data-testid="menu"><div brnMenuItem>Item</div></div>
		</div>
	`,
})
class TriggerHost {
	public readonly hover = input(false);
}

describe('BrnMenuBackdrop', () => {
	it.each([false, true])(
		'does not start an entry phase when initially open (controlled=%s) [menu-126]',
		async (controlled) => {
			const fixture = TestBed.createComponent(InitiallyOpenHost);
			fixture.componentRef.setInput('controlled', controlled);
			fixture.detectChanges();
			const seen = [find('backdrop')?.hasAttribute('data-starting-style') ?? false];
			await settle(fixture);
			seen.push(get('backdrop').hasAttribute('data-starting-style'));

			expect(seen).toEqual([false, false]);
			expect(get('backdrop').hasAttribute('data-open')).toBe(true);
			fixture.destroy();
		},
	);

	it('sets pointer-events: none on the backdrop of a menu opened by hover [menu-127]', async () => {
		const fixture = TestBed.createComponent(TriggerHost);
		fixture.componentRef.setInput('hover', true);
		await settle(fixture);

		await userEvent.hover(get('trigger'));
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
		});

		expect(get('backdrop').style.pointerEvents).toBe('none');
		fixture.destroy();
	});

	it('does not set pointer-events: none on the backdrop of a menu opened by a click [menu-128]', async () => {
		const fixture = TestBed.createComponent(TriggerHost);
		await settle(fixture);

		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
		});

		expect(get('backdrop').style.pointerEvents).not.toBe('none');
		fixture.destroy();
	});
});
