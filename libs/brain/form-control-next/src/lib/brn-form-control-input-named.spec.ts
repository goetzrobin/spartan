import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BRN_CHECKED_CONTROL, BrnFormControl, BrnFormControlInput, provideBrnFormControl } from '../index';

@Component({
	imports: [BrnFormControl, BrnFormControlInput],
	providers: [provideBrnFormControl<boolean>({ idPrefix: 'named-', equalProposal: 'refused', ...BRN_CHECKED_CONTROL })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnFormControl name="terms">
			<input brnFormControlInput [brnFormControlInputNamed]="options()?.named" />
		</div>
	`,
})
class NamedHost {
	public readonly options = signal<{ readonly named: boolean | '' | null | undefined } | null>(null);
}

describe('BrnFormControlInput: the name of the native input', () => {
	it.each([
		{ options: null, name: 'no options object', result: 'terms' },
		{ options: { named: null }, name: 'null', result: 'terms' },
		{ options: { named: undefined }, name: 'undefined', result: 'terms' },
		{ options: { named: '' }, name: 'the bare attribute', result: 'terms' },
		{ options: { named: false }, name: 'false', result: null },
	] as const)('is $result for $name', ({ options, result }) => {
		const fixture = TestBed.createComponent(NamedHost);
		fixture.componentInstance.options.set(options);
		fixture.detectChanges();
		const element: HTMLElement = fixture.nativeElement;
		expect(element.querySelector('input')?.getAttribute('name')).toBe(result);
	});
});
