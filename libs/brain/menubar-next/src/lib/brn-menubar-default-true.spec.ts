import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenubar, BrnMenubarImports, BrnMenubarMenu } from '../index';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar [loopFocus]="options()?.value">
			<div brnMenubarMenu [loopFocus]="options()?.value" [highlightItemOnHover]="options()?.value"></div>
		</div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly menu = viewChild.required(BrnMenubarMenu);
	public readonly menubar = viewChild.required(BrnMenubar);
}

describe('inputs of a menubar that are on by default', () => {
	describe.each([
		{ name: 'BrnMenubar.loopFocus', read: (host: UnsetHost) => host.menubar().loopFocus() },
		{ name: 'BrnMenubarMenu.loopFocus', read: (host: UnsetHost) => host.menu().loopFocus() },
		{ name: 'BrnMenubarMenu.highlightItemOnHover', read: (host: UnsetHost) => host.menu().highlightItemOnHover() },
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
