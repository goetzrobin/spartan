import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnTextarea } from './brn-textarea';

@Component({
	imports: [BrnTextarea],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<textarea [disabled]="disabled()" brnTextarea></textarea>
	`,
})
class TextareaDisabledHost {
	public readonly disabled = input(false);
}

describe('BrnTextarea, ng-primitives textarea-primitive', () => {
	describe('id', () => {
		it('should set a generated id when none is provided [ngta-8]', async () => {
			await render(`<textarea brnTextarea></textarea>`, { imports: [BrnTextarea] });
			const control = screen.getByRole('textbox');
			expect(control).toHaveAttribute('id');
			expect(control.id).toMatch(/^brn-field-control.*-\d+$/);
		});

		it('should apply the provided id [ngta-9]', async () => {
			await render(`<textarea brnTextarea id="custom-id"></textarea>`, { imports: [BrnTextarea] });
			expect(screen.getByRole('textbox')).toHaveAttribute('id', 'custom-id');
		});
	});

	describe('disabled', () => {
		it('should not be disabled by default [ngta-10]', async () => {
			await render(`<textarea brnTextarea></textarea>`, { imports: [BrnTextarea] });
			const control = screen.getByRole('textbox');
			expect(control).not.toHaveAttribute('disabled');
			expect(control).not.toHaveAttribute('data-disabled');
		});

		it('should reflect the disabled state when it changes [ngta-11]', async () => {
			const { fixture } = await render(TextareaDisabledHost, { componentInputs: { disabled: false } });
			const control = screen.getByRole('textbox');
			expect(control).not.toHaveAttribute('disabled');
			expect(control).not.toHaveAttribute('data-disabled');

			fixture.componentRef.setInput('disabled', true);
			await fixture.whenStable();

			expect(control).toHaveAttribute('disabled');
			expect(control).toHaveAttribute('data-disabled', '');
		});

		it('should add the disabled attribute when the form control is disabled via ReactiveForms [ngta-12]', async () => {
			const { detectChanges } = await render(`<textarea brnTextarea [formControl]="control"></textarea>`, {
				imports: [BrnTextarea, ReactiveFormsModule],
				componentProperties: { control: new FormControl({ value: '', disabled: true }) },
			});
			detectChanges();
			const control = screen.getByRole('textbox');
			expect(control).toHaveAttribute('disabled');
			expect(control).toBeDisabled();
		});

		it('should not allow text entry when disabled [ngta-13]', async () => {
			const user = userEvent.setup();
			await render(`<textarea brnTextarea disabled="true"></textarea>`, { imports: [BrnTextarea] });
			const control = screen.getByRole('textbox');
			fireEvent.focus(control);
			await user.type(control, 'Hello World');
			expect(control).toHaveValue('');
		});
	});

	describe('interactions', () => {
		it('should set data-focus on focus and remove on blur [ngta-16]', async () => {
			await render(`<textarea brnTextarea></textarea>`, { imports: [BrnTextarea] });
			const control = screen.getByRole('textbox');
			expect(control).not.toHaveAttribute('data-focused');
			fireEvent.focus(control);
			expect(control).toHaveAttribute('data-focused', '');
			fireEvent.blur(control);
			expect(control).not.toHaveAttribute('data-focused');
		});
	});

	describe('typing', () => {
		it('should allow typing text into the textarea [ngta-19]', async () => {
			const user = userEvent.setup();
			await render(`<textarea brnTextarea></textarea>`, { imports: [BrnTextarea] });
			const control = screen.getByRole('textbox');
			await user.click(control);
			await user.type(control, 'Hello World');
			expect(control).toHaveValue('Hello World');
		});
	});

	describe('form control status', () => {
		it('should add data attributes for form control status when ngModel is used [ngta-20]', async () => {
			const { fixture } = await render(`<textarea brnTextarea [(ngModel)]="value"></textarea>`, {
				imports: [BrnTextarea, FormsModule],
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
		it('should connect the label and description with the textarea [ngta-21]', async () => {
			await render(
				`<div brnField>
					<label brnFieldLabel id="label-id">Custom Label</label>
					<textarea brnTextarea id="custom-id"></textarea>
					<div brnFieldDescription id="description-id">Helpful description</div>
				</div>`,
				{ imports: [BrnTextarea, ...BrnFieldImports] },
			);
			const control = screen.getByRole('textbox', { name: 'Custom Label' });
			expect(control).toHaveAttribute('id', 'custom-id');
			expect(screen.getByText('Custom Label')).toHaveAttribute('for', 'custom-id');
			expect(control).toHaveAttribute('aria-labelledby', 'label-id');
			expect(control).toHaveAttribute('aria-describedby', 'description-id');
		});
	});
});
