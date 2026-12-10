import type { ComponentFixture } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, type ValidationErrors, Validators } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

const imports = [...BrnFieldImports, ReactiveFormsModule];

const TRACKED = `<div brnField validationMode="onBlur" #field="brnField" data-testid="field">
	<input [formControl]="control" brnFieldControl />
	<output data-testid="kind">{{ field.validity().kind }}</output>
</div>`;

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

async function hides(fixture: ComponentFixture<unknown>, error: HTMLElement | null): Promise<void> {
	await vi.waitFor(() => {
		fixture.detectChanges();
		expect(error).toHaveAttribute('hidden');
	});
}

describe('BrnField, ng-primitives NgpFormField', () => {
	describe('initialisation', () => {
		it('should initialise correctly [ngfld-66]', async () => {
			await render(`<div brnField data-testid="field"></div>`, { imports });
			expect(screen.getByTestId('field')).toBeInTheDocument();
		});

		it('should work without a form control [ngfld-67]', async () => {
			await render(
				`<div brnField data-testid="field">
					<input />
				</div>`,
				{ imports },
			);
			const formField = screen.getByTestId('field');
			expect(formField).toBeInTheDocument();
			expect(formField).not.toHaveAttribute('data-invalid');
			expect(formField).not.toHaveAttribute('data-valid');
			expect(formField).not.toHaveAttribute('data-touched');
		});
	});

	describe('status tracking', () => {
		it('should track form control status with reactive forms [ngfld-68]', async () => {
			const control = new FormControl('', { validators: [] });
			const { fixture } = await render(TRACKED, { imports, componentProperties: { control } });
			const formField = screen.getByTestId('field');
			expect(formField).not.toHaveAttribute('data-touched');
			expect(formField).not.toHaveAttribute('data-dirty');
			expect(formField).not.toHaveAttribute('data-invalid');
			expect(formField).not.toHaveAttribute('data-valid');

			control.markAsTouched();
			await settle(fixture);
			expect(formField).toHaveAttribute('data-valid', '');
			expect(formField).not.toHaveAttribute('data-invalid');
			expect(formField).not.toHaveAttribute('data-dirty');
		});

		it('should update status when form control is touched and dirty [ngfld-69]', async () => {
			const control = new FormControl('');
			const { fixture } = await render(TRACKED, { imports, componentProperties: { control } });
			const formField = screen.getByTestId('field');
			expect(formField).not.toHaveAttribute('data-touched');
			expect(formField).not.toHaveAttribute('data-dirty');

			control.markAsTouched();
			control.markAsDirty();
			await settle(fixture);
			expect(formField).toHaveAttribute('data-touched', '');
			expect(formField).toHaveAttribute('data-dirty', '');
		});

		it('should show invalid status when form control has validation errors [ngfld-70]', async () => {
			const control = new FormControl('', {
				validators: [(tested) => (tested.value ? null : { required: true })],
			});
			const { fixture } = await render(TRACKED, { imports, componentProperties: { control } });
			const formField = screen.getByTestId('field');
			expect(formField).not.toHaveAttribute('data-invalid');
			expect(formField).not.toHaveAttribute('data-valid');

			control.markAsTouched();
			await settle(fixture);
			expect(formField).toHaveAttribute('data-invalid', '');
			expect(formField).not.toHaveAttribute('data-valid');

			control.setValue('test');
			await settle(fixture);
			expect(formField).toHaveAttribute('data-valid', '');
			expect(formField).not.toHaveAttribute('data-invalid');
		});

		it('should show disabled status when form control is disabled [ngfld-71]', async () => {
			await render(TRACKED, {
				imports,
				componentProperties: { control: new FormControl({ value: '', disabled: true }) },
			});
			expect(screen.getByTestId('field')).toHaveAttribute('data-disabled', '');
		});

		it('should handle pending status for async validators [ngfld-72]', async () => {
			const release = vi.fn<(errors: ValidationErrors | null) => void>();
			const control = new FormControl('', {
				asyncValidators: [
					(): Promise<ValidationErrors | null> =>
						new Promise((resolve) => {
							release.mockImplementation(resolve);
						}),
				],
			});
			const { fixture } = await render(TRACKED, { imports, componentProperties: { control } });
			const formField = screen.getByTestId('field');

			control.setValue('test');
			control.markAsTouched();
			await settle(fixture);
			expect(control.pending).toBe(true);
			expect(screen.getByTestId('kind')).toHaveTextContent('pending');
			expect(formField).toHaveAttribute('data-touched', '');
			expect(formField).not.toHaveAttribute('data-pending');
			expect(formField).not.toHaveAttribute('data-valid');
			expect(formField).not.toHaveAttribute('data-invalid');

			release(null);
			await vi.waitFor(() => {
				fixture.detectChanges();
				expect(screen.getByTestId('kind')).toHaveTextContent('valid');
			});
			expect(formField).toHaveAttribute('data-valid', '');
		});

		it('should track validation errors from form control [ngfld-73]', async () => {
			const control = new FormControl('', {
				validators: [
					(tested) => (!tested.value ? { required: true } : null),
					(tested) => (tested.value && tested.value.length < 3 ? { minlength: true } : null),
				],
			});
			const { container, fixture } = await render(
				`<div brnField validationMode="onBlur">
					<input [formControl]="control" brnFieldControl />
					<div id="req-error" brnFieldError match="required">Required</div>
					<div id="min-error" brnFieldError match="minlength">Min length</div>
				</div>`,
				{ imports, componentProperties: { control } },
			);
			const requiredError = container.querySelector<HTMLElement>('#req-error');
			const minError = container.querySelector<HTMLElement>('#min-error');
			expect(requiredError).toHaveAttribute('hidden');
			expect(minError).toHaveAttribute('hidden');

			control.markAsTouched();
			await settle(fixture);
			expect(requiredError).not.toHaveAttribute('hidden');
			expect(requiredError).toHaveTextContent('Required');
			expect(minError).toHaveAttribute('hidden');

			control.setValue('ab');
			await settle(fixture);
			expect(minError).not.toHaveAttribute('hidden');
			expect(minError).toHaveTextContent('Min length');
			await hides(fixture, requiredError);

			control.setValue('valid');
			await settle(fixture);
			await hides(fixture, requiredError);
			await hides(fixture, minError);
		});

		it('should handle form control status subscription cleanup [ngfld-74]', async () => {
			const control = new FormControl('');
			const { fixture } = await render(TRACKED, { imports, componentProperties: { control } });

			fixture.destroy();
			expect(() => {
				fixture.destroy();
			}).not.toThrow();
			expect(() => {
				control.markAsTouched();
				control.setValue('after destroy');
			}).not.toThrow();
		});
	});

	describe('label registration', () => {
		it('should track labels registration and removal [ngfld-75]', async () => {
			const { rerender, fixture } = await render(
				`<div brnField>
					@if (showLabel1) {
						<label id="label-1" brnFieldLabel>Label 1</label>
					}
					@if (showLabel2) {
						<label id="label-2" brnFieldLabel>Label 2</label>
					}
					<input brnFieldControl />
				</div>`,
				{ imports, componentProperties: { showLabel1: true, showLabel2: false } },
			);
			const input = screen.getByRole('textbox');
			expect(input).toHaveAttribute('aria-labelledby', 'label-1');

			await rerender({ componentProperties: { showLabel1: true, showLabel2: true } });
			await fixture.whenStable();
			expect(input).toHaveAttribute('aria-labelledby', 'label-2');

			await rerender({ componentProperties: { showLabel1: false, showLabel2: true } });
			await fixture.whenStable();
			expect(input).toHaveAttribute('aria-labelledby', 'label-2');

			await rerender({ componentProperties: { showLabel1: false, showLabel2: false } });
			await fixture.whenStable();
			expect(input).not.toHaveAttribute('aria-labelledby');
		});

		it('should track form control ID registration and removal [ngfld-76]', async () => {
			const { rerender, fixture } = await render(
				`<div brnField>
					<label id="test-label" brnFieldLabel data-testid="label">Test Label</label>
					@if (showControl) {
						<input id="test-control" brnFieldControl />
					}
				</div>`,
				{ imports, componentProperties: { showControl: false } },
			);
			const label = screen.getByTestId('label');
			expect(label).not.toHaveAttribute('for');

			await rerender({ componentProperties: { showControl: true } });
			await fixture.whenStable();
			expect(label).toHaveAttribute('for', 'test-control');

			await rerender({ componentProperties: { showControl: false } });
			await fixture.whenStable();
			expect(label).not.toHaveAttribute('for');
		});
	});

	describe('description registration', () => {
		it('should track descriptions registration and removal [ngfld-77]', async () => {
			const { rerender, fixture } = await render(
				`<div brnField>
					@if (showDesc1) {
						<div id="desc-1" brnFieldDescription>Description 1</div>
					}
					@if (showDesc2) {
						<div id="desc-2" brnFieldDescription>Description 2</div>
					}
					<input brnFieldControl />
				</div>`,
				{ imports, componentProperties: { showDesc1: true, showDesc2: false } },
			);
			const input = screen.getByRole('textbox');
			expect(input).toHaveAttribute('aria-describedby', 'desc-1');

			await rerender({ componentProperties: { showDesc1: true, showDesc2: true } });
			await fixture.whenStable();
			expect(input).toHaveAttribute('aria-describedby', 'desc-1 desc-2');

			await rerender({ componentProperties: { showDesc1: false, showDesc2: true } });
			await fixture.whenStable();
			expect(input).toHaveAttribute('aria-describedby', 'desc-2');

			await rerender({ componentProperties: { showDesc1: false, showDesc2: false } });
			await fixture.whenStable();
			expect(input).not.toHaveAttribute('aria-describedby');
		});
	});

	describe('accessible relationships (ARIA)', () => {
		const DESCRIBED = `<div brnField validationMode="onBlur">
			<label id="lbl" brnFieldLabel>Name</label>
			<input [formControl]="control" brnFieldControl />
			<div id="hint" brnFieldDescription>Enter your name</div>
			<div id="req" brnFieldError match="required">Required</div>
		</div>`;

		it('should reference both description and error ids in aria-describedby [ngfld-78]', async () => {
			const control = new FormControl('', [Validators.required]);
			const { fixture } = await render(DESCRIBED, { imports, componentProperties: { control } });
			const input = screen.getByRole('textbox');
			expect(input).toHaveAttribute('aria-describedby', 'hint');

			control.markAsTouched();
			await settle(fixture);
			expect(input).toHaveAttribute('aria-describedby', 'hint req');
		});

		it('should drop the error id from aria-describedby once the control is valid [ngfld-79]', async () => {
			const control = new FormControl('', [Validators.required]);
			control.markAsTouched();
			const { fixture } = await render(DESCRIBED, { imports, componentProperties: { control } });
			const input = screen.getByRole('textbox');
			expect(input).toHaveAttribute('aria-describedby', 'hint req');

			control.setValue('Ada');
			await settle(fixture);
			expect(input).toHaveAttribute('aria-describedby', 'hint');
		});

		it('should expose aria-invalid on the control once it is invalid and touched [ngfld-80]', async () => {
			const control = new FormControl('', [Validators.required]);
			const { fixture } = await render(TRACKED, { imports, componentProperties: { control } });
			const input = screen.getByRole('textbox');
			expect(input).not.toHaveAttribute('aria-invalid');

			control.markAsTouched();
			await settle(fixture);
			expect(input).toHaveAttribute('aria-invalid', 'true');

			control.setValue('valid');
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');
		});

		it('should not expose aria-invalid when there is no tracked control [ngfld-81]', async () => {
			await render(
				`<div brnField>
					<input brnFieldControl />
				</div>`,
				{ imports },
			);
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
		});

		it('SUSPECTED BUG: references the error id even while pristine and untouched [ngfld-82]', async () => {
			const control = new FormControl('', [Validators.required]);
			await render(
				`<div brnField data-testid="field">
					<input [formControl]="control" brnFieldControl />
					<div id="req" brnFieldError match="required">Required</div>
				</div>`,
				{ imports, componentProperties: { control } },
			);
			const input = screen.getByRole('textbox');
			const formField = screen.getByTestId('field');
			expect(control.invalid).toBe(true);
			expect(formField).not.toHaveAttribute('data-dirty');
			expect(formField).not.toHaveAttribute('data-touched');
			expect(formField).not.toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('aria-describedby');
			expect(document.getElementById('req')).toHaveAttribute('hidden');
		});

		it('SUSPECTED BUG: does not expose aria-required for a required control [ngfld-83]', async () => {
			const control = new FormControl('', [Validators.required]);
			await render(
				`<div brnField>
					<input [formControl]="control" brnFieldControl />
				</div>`,
				{ imports, componentProperties: { control } },
			);
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-required');
		});
	});
});
