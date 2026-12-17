import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnInput } from './brn-input';

@Component({
	imports: [BrnInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input [disabled]="disabled()" brnInput />
	`,
})
class InputDisabledHost {
	public readonly disabled = input(false);
}

describe('BrnInput, ng-primitives input-primitive', () => {
	describe('id', () => {
		it('should set a generated id when none is provided [nginp-8]', async () => {
			await render(`<input brnInput />`, { imports: [BrnInput] });
			const control = screen.getByRole('textbox');
			expect(control).toHaveAttribute('id');
			expect(control.id).toMatch(/^brn-field-control.*-\d+$/);
		});

		it('should allow the user to set a custom id [nginp-9]', async () => {
			await render(`<input brnInput id="custom-input-id" />`, { imports: [BrnInput] });
			expect(screen.getByRole('textbox')).toHaveAttribute('id', 'custom-input-id');
		});
	});

	describe('disabled', () => {
		it('should not be disabled by default [nginp-10]', async () => {
			await render(`<input brnInput />`, { imports: [BrnInput] });
			const control = screen.getByRole('textbox');
			expect(control).not.toHaveAttribute('disabled');
			expect(control).not.toHaveAttribute('data-disabled');
		});

		it('should set the disabled attribute when disabled is true [nginp-11]', async () => {
			await render(`<input brnInput disabled />`, { imports: [BrnInput] });
			const control = screen.getByRole('textbox');
			expect(control).toHaveAttribute('disabled');
			expect(control).toBeDisabled();
		});

		it('should set the data-disabled attribute when disabled [nginp-12]', async () => {
			await render(`<input brnInput disabled />`, { imports: [BrnInput] });
			expect(screen.getByRole('textbox')).toHaveAttribute('data-disabled', '');
		});

		it('should reflect the disabled state when it changes [nginp-13]', async () => {
			const { fixture } = await render(InputDisabledHost, { componentInputs: { disabled: false } });
			const control = screen.getByRole('textbox');
			expect(control).not.toHaveAttribute('disabled');
			expect(control).not.toHaveAttribute('data-disabled');

			fixture.componentRef.setInput('disabled', true);
			await fixture.whenStable();

			expect(control).toHaveAttribute('disabled');
			expect(control).toHaveAttribute('data-disabled', '');
		});

		it('should add the disabled attribute when the form control is disabled via ReactiveForms [nginp-14]', async () => {
			const { detectChanges } = await render(`<input brnInput [formControl]="control" />`, {
				imports: [BrnInput, ReactiveFormsModule],
				componentProperties: { control: new FormControl({ value: '', disabled: true }) },
			});
			detectChanges();
			const control = screen.getByRole('textbox');
			expect(control).toHaveAttribute('disabled');
			expect(control).toBeDisabled();
		});

		it('should not allow text entry when disabled [nginp-15]', async () => {
			const user = userEvent.setup();
			await render(`<input brnInput disabled="true" />`, { imports: [BrnInput] });
			const control = screen.getByRole('textbox');
			fireEvent.focus(control);
			await user.type(control, 'Hello World');
			expect(control).toHaveValue('');
		});
	});

	describe('interactions', () => {
		it('should add the data-focus attribute on focus [nginp-18]', async () => {
			await render(`<input brnInput />`, { imports: [BrnInput] });
			const control = screen.getByRole('textbox');
			expect(control).not.toHaveAttribute('data-focused');
			fireEvent.focus(control);
			expect(control).toHaveAttribute('data-focused', '');
			fireEvent.blur(control);
			expect(control).not.toHaveAttribute('data-focused');
		});
	});

	describe('typing', () => {
		it('should allow typing text into the input [nginp-21]', async () => {
			const user = userEvent.setup();
			await render(`<input brnInput />`, { imports: [BrnInput] });
			const control = screen.getByRole('textbox');
			await user.click(control);
			await user.type(control, 'Hello World');
			expect(control).toHaveValue('Hello World');
		});

		it('should support typing with the spacebar key [nginp-22]', async () => {
			const user = userEvent.setup();
			await render(`<input brnInput />`, { imports: [BrnInput] });
			const control = screen.getByRole('textbox');
			await user.click(control);
			await user.type(control, 'Hello');
			await user.keyboard(' ');
			await user.type(control, 'Angular');
			await user.keyboard('  ');
			await user.type(control, 'Primitives');
			expect(control).toHaveValue('Hello Angular  Primitives');
		});
	});

	describe('form control status', () => {
		it('should add data attributes for form control status when ngModel is used [nginp-23]', async () => {
			const { fixture } = await render(`<input brnInput [(ngModel)]="value" />`, {
				imports: [BrnInput, FormsModule],
				componentProperties: { value: '' },
			});
			await fixture.whenStable();
			const control = screen.getByRole('textbox');
			expect(control).not.toHaveAttribute('data-valid');
			expect(control).not.toHaveAttribute('data-invalid');
			expect(control).not.toHaveAttribute('data-pristine');
			expect(control).not.toHaveAttribute('data-dirty');
			expect(control).not.toHaveAttribute('data-touched');

			fireEvent.focus(control);
			fireEvent.input(control, { target: { value: '' } });
			expect(control).toHaveAttribute('data-dirty', '');
			expect(control).not.toHaveAttribute('data-touched');
			expect(control).not.toHaveAttribute('data-valid');

			fireEvent.blur(control);
			await fixture.whenStable();

			expect(control).not.toHaveAttribute('data-pristine');
			expect(control).toHaveAttribute('data-dirty', '');
			expect(control).toHaveAttribute('data-touched', '');
			expect(control).toHaveAttribute('data-valid', '');
			expect(control).not.toHaveAttribute('data-invalid');
		});
	});

	describe('form field integration', () => {
		it('should connect the label with the input [nginp-24]', async () => {
			await render(
				`<div brnField>
					<label brnFieldLabel id="label-id">Custom Label</label>
					<input brnInput id="custom-id" />
				</div>`,
				{ imports: [BrnInput, ...BrnFieldImports] },
			);
			const control = screen.getByRole('textbox', { name: 'Custom Label' });
			const label = screen.getByText('Custom Label');
			expect(label).toHaveAttribute('for', 'custom-id');
			expect(control).toHaveAttribute('id', 'custom-id');
			expect(control).toHaveAttribute('aria-labelledby', 'label-id');
		});

		it('should describe the input with a description [nginp-25]', async () => {
			await render(
				`<div brnField>
					<label brnFieldLabel>Label</label>
					<input brnInput id="described-id" />
					<div brnFieldDescription id="description-id">Helpful description</div>
				</div>`,
				{ imports: [BrnInput, ...BrnFieldImports] },
			);
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'description-id');
		});
	});
});
