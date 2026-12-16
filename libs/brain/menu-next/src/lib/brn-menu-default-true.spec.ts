import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenu, BrnMenuImports, BrnMenuItem, BrnSubmenu, BrnSubmenuTrigger } from '../index';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu defaultOpen [loopFocus]="options()?.value" [highlightItemOnHover]="options()?.value">
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuItem [focusableWhenDisabled]="options()?.value">Item</div>
				<div brnSubmenu [loopFocus]="options()?.value" [highlightItemOnHover]="options()?.value">
					<div brnSubmenuTrigger [openOnHover]="options()?.value">More</div>
				</div>
			</div>
		</div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly submenu = viewChild.required(BrnSubmenu);
	public readonly menu = viewChild.required(BrnMenu);
	public readonly submenuTrigger = viewChild.required(BrnSubmenuTrigger);
	public readonly item = viewChild.required(BrnMenuItem);
}

describe('inputs of a menu that are on by default', () => {
	describe.each([
		{ name: 'BrnMenu.loopFocus', read: (host: UnsetHost) => host.menu().loopFocus() },
		{ name: 'BrnMenu.highlightItemOnHover', read: (host: UnsetHost) => host.menu().highlightItemOnHover() },
		{ name: 'BrnMenuItem.focusableWhenDisabled', read: (host: UnsetHost) => host.item().focusableWhenDisabled() },
		{ name: 'BrnSubmenu.loopFocus', read: (host: UnsetHost) => host.submenu().loopFocus() },
		{ name: 'BrnSubmenu.highlightItemOnHover', read: (host: UnsetHost) => host.submenu().highlightItemOnHover() },
		{ name: 'BrnSubmenuTrigger.openOnHover', read: (host: UnsetHost) => host.submenuTrigger().openOnHover() },
	])('$name', ({ read }) => {
		it.each([
			{ options: null, name: 'no options object', result: true },
			{ options: { value: null }, name: 'null', result: true },
			{ options: { value: undefined }, name: 'undefined', result: true },
			{ options: { value: false }, name: 'false', result: false },
			{ options: { value: '' }, name: 'the bare attribute', result: true },
		] as const)('is $result for $name', async ({ options, result }) => {
			const fixture = TestBed.createComponent(UnsetHost);
			fixture.componentInstance.options.set(options);
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();
			expect(read(fixture.componentInstance)).toBe(result);
			fixture.destroy();
		});
	});
});
