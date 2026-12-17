import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';
import { BrnField } from './brn-field';

@Component({
	selector: 'brn-test-form-field',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnField, inputs: ['validationMode'] }],
	template: '<ng-content />',
})
class FormField {}

const imports = [...BrnFieldImports, ReactiveFormsModule, FormField];

describe('BrnField as a host directive, ng-primitives FormField (reusable component)', () => {
	it('renders and projects its content [ngfld-54]', async () => {
		const { container } = await render(
			`<brn-test-form-field>
				<label brnFieldLabel>Username</label>
				<input brnFieldControl />
			</brn-test-form-field>`,
			{ imports },
		);
		expect(container.querySelector('brn-test-form-field')).toBeInTheDocument();
		expect(container.querySelector('label')).toHaveTextContent('Username');
		expect(screen.getByLabelText('Username')).toBe(container.querySelector('input'));
	});

	it('wires the label to the control via for/aria-labelledby [ngfld-55]', async () => {
		const { container } = await render(
			`<brn-test-form-field>
				<label id="username-label" brnFieldLabel>Username</label>
				<input id="username" brnFieldControl />
			</brn-test-form-field>`,
			{ imports },
		);
		expect(container.querySelector('label')).toHaveAttribute('for', 'username');
		expect(container.querySelector('input')).toHaveAttribute('aria-labelledby', 'username-label');
	});

	it('wires descriptions into aria-describedby [ngfld-56]', async () => {
		const { container } = await render(
			`<brn-test-form-field>
				<label brnFieldLabel>Username</label>
				<input brnFieldControl />
				<div id="hint" brnFieldDescription>Pick something memorable</div>
			</brn-test-form-field>`,
			{ imports },
		);
		expect(container.querySelector('input')).toHaveAttribute('aria-describedby', 'hint');
	});

	it('reflects validity as data attributes and aria-invalid [ngfld-57]', async () => {
		const control = new FormControl('', [Validators.required]);
		const { container, fixture } = await render(
			`<brn-test-form-field validationMode="onBlur">
				<label brnFieldLabel>Username</label>
				<input [formControl]="control" brnFieldControl />
				<div id="required" brnFieldError match="required">Required</div>
			</brn-test-form-field>`,
			{ imports, componentProperties: { control } },
		);
		const formField = container.querySelector('brn-test-form-field');
		const input = container.querySelector('input');
		expect(formField).not.toHaveAttribute('data-invalid');
		expect(formField).not.toHaveAttribute('data-valid');
		expect(input).not.toHaveAttribute('aria-invalid');
		expect(input).not.toHaveAttribute('aria-describedby');

		control.markAsTouched();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(formField).toHaveAttribute('data-invalid', '');
		expect(input).toHaveAttribute('aria-invalid', 'true');
		expect(input).toHaveAttribute('aria-describedby', 'required');

		control.setValue('ada');
		fixture.detectChanges();
		await fixture.whenStable();
		expect(formField).toHaveAttribute('data-valid', '');
		expect(formField).not.toHaveAttribute('data-invalid');
		expect(input).not.toHaveAttribute('aria-invalid');
		expect(input).not.toHaveAttribute('aria-describedby');
	});

	it('reflects the disabled state onto the wrapper and projected parts [ngfld-58]', async () => {
		const { container } = await render(
			`<brn-test-form-field>
				<label brnFieldLabel>Username</label>
				<input [formControl]="control" brnFieldControl />
				<div brnFieldDescription>Hint</div>
			</brn-test-form-field>`,
			{ imports, componentProperties: { control: new FormControl({ value: '', disabled: true }) } },
		);
		expect(container.querySelector('brn-test-form-field')).toHaveAttribute('data-disabled', '');
		expect(container.querySelector('label')).toHaveAttribute('data-disabled', '');
		expect(container.querySelector('input')).toHaveAttribute('data-disabled', '');
		expect(container.querySelector('input')).toBeDisabled();
		expect(container.querySelector('[brnFieldDescription]')).toHaveAttribute('data-disabled', '');
	});
});
