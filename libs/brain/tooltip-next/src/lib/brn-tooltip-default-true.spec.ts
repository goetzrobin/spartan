import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnTooltipImports, BrnTooltipTrigger } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTooltip><button brnTooltipTrigger [closeOnClick]="options()?.value">Help</button></div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly trigger = viewChild.required(BrnTooltipTrigger);
}

describe('inputs of a tooltip trigger that are on by default', () => {
	describe.each([{ name: 'BrnTooltipTrigger.closeOnClick', read: (host: UnsetHost) => host.trigger().closeOnClick() }])(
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
