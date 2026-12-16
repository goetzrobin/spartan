import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnField, BrnFieldControl, BrnFieldImports, BrnFieldLabel, BrnFieldset, BrnForm } from '../index';

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [errors]="null" [validationMode]="null" [showErrors]="null">
			<fieldset brnFieldset [aria-labelledby]="null">
				<div
					brnField
					[name]="null"
					[validate]="null"
					[validationMode]="null"
					[validationDebounceTime]="null"
					[showErrors]="null"
				>
					<label brnFieldLabel [for]="null">Email</label>
					<input
						brnFieldControl
						[name]="null"
						[aria-labelledby]="null"
						[aria-describedby]="null"
						[aria-invalid]="unset"
					/>
				</div>
			</fieldset>
		</form>
	`,
})
class NullInputs {
	protected readonly unset = null;
	public readonly form = viewChild.required(BrnForm);
	public readonly fieldset = viewChild.required(BrnFieldset);
	public readonly field = viewChild.required(BrnField);
	public readonly label = viewChild.required(BrnFieldLabel);
	public readonly control = viewChild.required(BrnFieldControl);
}

describe('field inputs without a value', () => {
	it('read undefined for null, and the parts stay connected', () => {
		const fixture = TestBed.createComponent(NullInputs);
		fixture.detectChanges();
		const { form, fieldset, field, label, control } = fixture.componentInstance;
		const read = {
			'form errors': form().errorsInput(),
			'form validationMode': form().validationModeInput(),
			'form showErrors': form().showErrors(),
			'fieldset aria-labelledby': fieldset().ariaLabelledby(),
			'field name': field().nameInput(),
			'field validate': field().validate(),
			'field validationMode': field().validationMode(),
			'field validationDebounceTime': field().validationDebounceTime(),
			'field showErrors': field().showErrors(),
			'label for': label().for(),
			'control name': control().nameInput(),
			'control aria-labelledby': control().ariaLabelledby(),
			'control aria-describedby': control().ariaDescribedby(),
			'control aria-invalid': control().ariaInvalidInput(),
		};
		expect(Object.entries(read).filter(([, value]) => value !== undefined)).toEqual([]);
		const input: HTMLElement = fixture.nativeElement.querySelector('input');
		expect(fixture.nativeElement.querySelector('label').getAttribute('for')).toBe(input.id);
		expect(input.hasAttribute('name')).toBe(false);
	});
});
