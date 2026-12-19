import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

function typeOffLayout(key: string): void {
	const target = document.activeElement ?? document.body;
	target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
	target.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }));
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true">
			<button brnMenuTrigger>Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="aa">Aa</div>
				<div brnMenuItem data-testid="ąa">ąa</div>
				<div brnMenuItem data-testid="ąb">ąb</div>
				<div brnMenuItem data-testid="ąc">ąc</div>
			</div>
		</div>
	`,
})
class DiacriticHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true">
			<button brnMenuTrigger>Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="submenu-trigger">Item 2</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<div brnMenuItem>Nested 2.1</div>
					</div>
				</ng-container>
				<div brnMenuItem>Item 3</div>
			</div>
		</div>
	`,
})
class SubmenuLabelHost {}

describe('BrnMenu root text navigation', () => {
	it('navigate to next options that begin with diacritic characters [menu-23]', async () => {
		const fixture = TestBed.createComponent(DiacriticHost);
		await settle(fixture);
		get('aa').focus();

		typeOffLayout('ą');
		await until(fixture, () => expect(focused()).toBe('ąa'));
		expect(get('ąa').getAttribute('tabindex')).toBe('0');
		fixture.destroy();
	});

	it('matches a submenu trigger label after a space + numeric suffix [menu-28]', async () => {
		const fixture = TestBed.createComponent(SubmenuLabelHost);
		await settle(fixture);
		get('item-1').focus();

		await userEvent.keyboard('Item 2');
		expect(focused()).toBe('submenu-trigger');
		await settle(fixture);
		expect(find('submenu')).toBeNull();
		fixture.destroy();
	});
});
