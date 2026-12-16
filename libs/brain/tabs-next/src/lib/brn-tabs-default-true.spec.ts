import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnTabsImports, BrnTabsList } from '../index';

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs><div brnTabsList [loopFocus]="options()?.value"></div></div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly list = viewChild.required(BrnTabsList);
}

describe('inputs of a tab list that are on by default', () => {
	describe.each([{ name: 'BrnTabsList.loopFocus', read: (host: UnsetHost) => host.list().loopFocus() }])(
		'$name',
		({ read }) => {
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
		},
	);
});
