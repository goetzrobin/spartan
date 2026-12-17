import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnContextMenu, BrnContextMenuImports } from '../index';

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu [loopFocus]="options()?.value" [highlightItemOnHover]="options()?.value"></div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly menu = viewChild.required(BrnContextMenu);
}

describe('inputs of a context menu that are on by default', () => {
	describe.each([
		{ name: 'BrnContextMenu.loopFocus', read: (host: UnsetHost) => host.menu().loopFocus() },
		{ name: 'BrnContextMenu.highlightItemOnHover', read: (host: UnsetHost) => host.menu().highlightItemOnHover() },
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
