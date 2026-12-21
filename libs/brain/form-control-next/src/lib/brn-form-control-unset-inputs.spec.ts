import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BRN_CHECKED_CONTROL, BrnFormControl, BrnFormControlInput, provideBrnFormControl } from '../index';

@Component({
	imports: [BrnFormControl, BrnFormControlInput],
	providers: [provideBrnFormControl<boolean>({ idPrefix: 'unset-', equalProposal: 'refused', ...BRN_CHECKED_CONTROL })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnFormControl [name]="null" [form]="null">
			<input brnFormControlInput />
		</div>
	`,
})
class NullInputs {
	public readonly control = viewChild.required(BrnFormControl);
}

describe('BrnFormControl inputs without a value', () => {
	it('reads undefined for null, and writes no name and no form', () => {
		const fixture = TestBed.createComponent(NullInputs);
		fixture.detectChanges();
		const control = fixture.componentInstance.control();
		expect([control.nameInput(), control.form()]).toEqual([undefined, undefined]);
		const element: HTMLElement = fixture.nativeElement.querySelector('input');
		expect([element.hasAttribute('name'), element.hasAttribute('form')]).toEqual([false, false]);
	});
});
