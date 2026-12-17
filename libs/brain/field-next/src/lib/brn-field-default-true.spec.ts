import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnFieldImports, BrnFieldLabel, BrnForm } from '../index';

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [preventsDefault]="options()?.value">
			<div brnField><label brnFieldLabel [nativeLabel]="options()?.value">Name</label></div>
		</form>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly form = viewChild.required(BrnForm);
	public readonly label = viewChild.required(BrnFieldLabel);
}

describe('inputs of a form and a field label that are on by default', () => {
	describe.each([
		{ name: 'BrnForm.preventsDefault', read: (host: UnsetHost) => host.form().preventsDefault() },
		{ name: 'BrnFieldLabel.nativeLabel', read: (host: UnsetHost) => host.label().nativeLabel() },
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
