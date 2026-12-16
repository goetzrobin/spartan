import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnAccordion } from '../index';

@Component({
	imports: [BrnAccordion],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion [collapsible]="options()?.value"></div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly accordion = viewChild.required(BrnAccordion);
}

describe('inputs of an accordion that are on by default', () => {
	describe.each([{ name: 'BrnAccordion.collapsible', read: (host: UnsetHost) => host.accordion().collapsible() }])(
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
