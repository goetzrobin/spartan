import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { get, hover, settle, until } from './brn-menu-testing.test';

const closeTransitionCss = `
	@keyframes brn-menu-reopen-during-close { from { opacity: 1; } to { opacity: 0.01; } }
	[data-testid='popup'][data-ending-style] { animation: brn-menu-reopen-during-close 10s linear forwards !important; }
`;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu keepMounted style="display: block; padding: 40px">
			<button brnMenuTrigger openOnHover [delay]="500" data-testid="trigger">Trigger</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
class CloseTransitionHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger openOnHover [delay]="0" data-testid="trigger">Trigger</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
class ZeroDelayHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="outside">Outside</button>
		<div brnMenu [open]="true" [modal]="false" [highlightItemOnHover]="false">
			<button brnMenuTrigger>Trigger</button>
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuItem>Item</div>
				<ng-container brnSubmenu keepMounted>
					<div brnSubmenuTrigger [delay]="0" data-testid="submenu-trigger">More</div>
					<div brnMenuPopup *brnMenuPortal>
						<div brnMenuItem>Submenu item</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class KeepMountedSubmenuHost {}

describe('BrnMenu root hover commits', () => {
	it('reopens immediately when re-hovering the trigger during its close transition [menu-124]', async () => {
		const style = document.createElement('style');
		style.textContent = closeTransitionCss;
		document.head.append(style);
		const fixture = TestBed.createComponent(CloseTransitionHost);
		await settle(fixture);
		const trigger = get('trigger');

		await userEvent.hover(trigger);
		await until(fixture, () => expect(get('popup').hasAttribute('data-open')).toBe(true));
		await userEvent.unhover(trigger);
		await until(fixture, () => expect(get('popup').hasAttribute('data-ending-style')).toBe(true));

		const reentered = performance.now();
		await userEvent.hover(trigger);
		await until(fixture, () => expect(get('popup').hasAttribute('data-open')).toBe(true));
		expect(performance.now() - reentered).toBeLessThan(200);
		expect(get('popup').hasAttribute('data-closed')).toBe(false);
		fixture.destroy();
		style.remove();
	});

	it('leaves focus outside the menu when a keepMounted submenu reopens on hover [menu-125]', async () => {
		const fixture = TestBed.createComponent(KeepMountedSubmenuHost);
		await settle(fixture);
		const outside = get('outside');
		const submenuTrigger = get('submenu-trigger');

		submenuTrigger.click();
		await until(fixture, () => expect(submenuTrigger.getAttribute('aria-expanded')).toBe('true'));
		submenuTrigger.click();
		await until(fixture, () => expect(submenuTrigger.getAttribute('aria-expanded')).toBe('false'));
		outside.focus();

		hover(submenuTrigger);
		await until(fixture, () => expect(submenuTrigger.getAttribute('aria-expanded')).toBe('true'));
		expect(document.activeElement).toBe(outside);
		fixture.destroy();
	});

	it('commits a hover open while the hover event is dispatched, unlike Base UI [menu-123]', async () => {
		const fixture = TestBed.createComponent(ZeroDelayHost);
		await settle(fixture);
		const trigger = get('trigger');
		const presentDuringEvent: boolean[] = [];
		trigger.addEventListener('pointerenter', () => {
			presentDuringEvent.push(document.querySelector('[data-testid="popup"]') !== null);
		});
		trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		trigger.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true }));
		await until(fixture, () => {
			expect(document.querySelector('[data-testid="popup"]')).not.toBeNull();
		});
		expect(presentDuringEvent).toEqual([true]);
		fixture.destroy();
	});
});
