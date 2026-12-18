import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnNavigationMenuImports, BrnNavigationMenuViewport } from '../index';

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu keepMounted>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup>
				<brn-navigation-menu-viewport [loopFocus]="options()?.value" />
			</div>
		</nav>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly viewport = viewChild.required(BrnNavigationMenuViewport);
}

describe('inputs of a navigation menu viewport that are on by default', () => {
	describe.each([
		{ name: 'BrnNavigationMenuViewport.loopFocus', read: (host: UnsetHost) => host.viewport().loopFocus() },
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
