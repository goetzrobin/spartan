import type { ComponentFixture } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, type ValidationErrors, Validators } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';

const imports = [...BrnFieldImports, ReactiveFormsModule];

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

describe('field parts together, ng-primitives Form Field Integration Tests', () => {
	it('should create a complete accessible form field [ngfld-84]', async () => {
		const nameControl = new FormControl('', [Validators.required, Validators.minLength(2)]);
		const { container, fixture } = await render(
			`<div brnField validationMode="onBlur" data-testid="field">
				<label id="name-label" brnFieldLabel>Name</label>
				<input id="name-input" [formControl]="nameControl" brnFieldControl placeholder="Enter your name" />
				<div id="name-help" brnFieldDescription>Enter your full name</div>
				<div id="name-required" brnFieldError match="required">Name is required</div>
				<div id="name-minlength" brnFieldError match="minlength">Name must be at least 2 characters</div>
			</div>`,
			{ imports, componentProperties: { nameControl } },
		);
		const label = container.querySelector('label');
		const input = container.querySelector('input');
		const description = container.querySelector('[brnFieldDescription]');
		const formField = screen.getByTestId('field');
		const requiredError = container.querySelector('#name-required');
		const minError = container.querySelector('#name-minlength');

		expect(input).toHaveAttribute('id', 'name-input');
		expect(input).toHaveAttribute('aria-labelledby', 'name-label');
		expect(input).toHaveAttribute('aria-describedby', 'name-help');
		expect(input).not.toHaveAttribute('aria-invalid');
		expect(label).toHaveAttribute('for', 'name-input');
		expect(formField).not.toHaveAttribute('data-invalid');
		expect(formField).not.toHaveAttribute('data-dirty');
		expect(requiredError).toHaveAttribute('hidden');

		nameControl.markAsTouched();
		await settle(fixture);
		expect(input).toHaveAttribute('aria-describedby', 'name-help name-required');
		expect(input).toHaveAttribute('aria-invalid', 'true');
		expect(formField).toHaveAttribute('data-invalid', '');
		expect(formField).not.toHaveAttribute('data-dirty');
		expect(input).toHaveAttribute('data-invalid', '');
		expect(label).toHaveAttribute('data-invalid', '');
		expect(description).toHaveAttribute('data-invalid', '');
		expect(requiredError).not.toHaveAttribute('hidden');
		expect(requiredError).toHaveTextContent('Name is required');
		expect(minError).toHaveAttribute('hidden');
	});

	it('should update all components when form state changes [ngfld-85]', async () => {
		const user = userEvent.setup();
		const emailControl = new FormControl('', [Validators.required, Validators.email]);
		const { container, fixture } = await render(
			`<div brnField validationMode="onBlur" data-testid="field">
				<label brnFieldLabel>Email</label>
				<input [formControl]="emailControl" brnFieldControl />
				<div brnFieldDescription>Enter a valid email address</div>
				<div brnFieldError match="required">Email is required</div>
				<div brnFieldError match="email">Please enter a valid email</div>
			</div>`,
			{ imports, componentProperties: { emailControl } },
		);
		const formField = screen.getByTestId('field');
		const input = screen.getByRole('textbox');
		const label = container.querySelector('label');
		const description = container.querySelector('[brnFieldDescription]');
		expect(emailControl.invalid).toBe(true);
		expect(formField).not.toHaveAttribute('data-invalid');
		expect(input).not.toHaveAttribute('data-invalid');
		expect(input).not.toHaveAttribute('aria-invalid');
		expect(label).not.toHaveAttribute('data-invalid');
		expect(description).not.toHaveAttribute('data-invalid');

		await user.type(input, 'invalid-email');
		await user.tab();
		await settle(fixture);
		expect(formField).toHaveAttribute('data-invalid', '');
		expect(formField).toHaveAttribute('data-touched', '');
		expect(formField).toHaveAttribute('data-dirty', '');
		expect(input).toHaveAttribute('data-invalid', '');
		expect(input).toHaveAttribute('data-touched', '');
		expect(input).toHaveAttribute('data-dirty', '');
		expect(input).toHaveAttribute('aria-invalid', 'true');
		expect(label).toHaveAttribute('data-invalid', '');
		expect(description).toHaveAttribute('data-invalid', '');

		await user.clear(input);
		await user.type(input, 'test@example.com');
		await settle(fixture);
		expect(formField).toHaveAttribute('data-valid', '');
		expect(formField).not.toHaveAttribute('data-invalid');
		expect(input).toHaveAttribute('data-valid', '');
		expect(input).not.toHaveAttribute('aria-invalid');
		expect(label).toHaveAttribute('data-valid', '');
		expect(description).toHaveAttribute('data-valid', '');
	});

	it('should handle multiple labels and descriptions in aria-labelledby and aria-describedby [ngfld-86]', async () => {
		const control = new FormControl('', [Validators.required]);
		const { fixture } = await render(
			`<div brnField validationMode="onBlur">
				<label id="primary-label" brnFieldLabel>Primary Label</label>
				<label id="secondary-label" brnFieldLabel>Secondary Label</label>
				<input id="multi-input" [formControl]="control" brnFieldControl />
				<div id="description-1" brnFieldDescription>First description</div>
				<div id="description-2" brnFieldDescription>Second description</div>
				<div id="error-1" brnFieldError>Error message</div>
			</div>`,
			{ imports, componentProperties: { control } },
		);
		const input = screen.getByRole('textbox');
		expect(input).toHaveAttribute('aria-labelledby', 'secondary-label');
		expect(input).toHaveAttribute('aria-describedby', 'description-1 description-2');

		control.markAsTouched();
		await settle(fixture);
		expect(input).toHaveAttribute('aria-describedby', 'description-1 description-2 error-1');
	});

	it('should handle label click behavior correctly [ngfld-87]', async () => {
		const user = userEvent.setup();
		const control = new FormControl(false);
		const { fixture } = await render(
			`<div brnField>
				<label brnFieldLabel>Click me</label>
				<input [formControl]="control" brnFieldControl type="checkbox" />
			</div>`,
			{ imports, componentProperties: { control } },
		);
		const input = screen.getByRole<HTMLInputElement>('checkbox');

		await user.click(screen.getByText('Click me'));
		await settle(fixture);
		expect(input.checked).toBe(true);
		expect(control.value).toBe(true);
		expect(input).toHaveFocus();
	});

	it('should handle disabled form controls properly [ngfld-88]', async () => {
		const { container } = await render(
			`<div brnField data-testid="field">
				<label brnFieldLabel>Disabled Field</label>
				<input [formControl]="control" brnFieldControl />
				<div brnFieldDescription>This field is disabled</div>
				<div brnFieldError>Error message</div>
			</div>`,
			{ imports, componentProperties: { control: new FormControl({ value: 'test', disabled: true }) } },
		);
		expect(screen.getByTestId('field')).toHaveAttribute('data-disabled', '');
		expect(container.querySelector('input')).toHaveAttribute('data-disabled', '');
		expect(container.querySelector('input')).toBeDisabled();
		expect(container.querySelector('label')).toHaveAttribute('data-disabled', '');
		expect(container.querySelector('[brnFieldDescription]')).toHaveAttribute('data-disabled', '');
		expect(container.querySelector('[brnFieldError]')).toHaveAttribute('data-disabled', '');
	});

	it('should handle dynamic component addition and removal [ngfld-89]', async () => {
		const control = new FormControl('', [Validators.required]);
		control.markAsTouched();
		const shown = { showLabel: true, showInput: true, showDescription: true, showError: true };
		const { container, rerender, fixture } = await render(
			`<div brnField validationMode="onBlur">
				@if (showLabel) {
					<label id="main-label" brnFieldLabel>Main Label</label>
				}
				@if (showInput) {
					<input id="dynamic-input" [formControl]="control" brnFieldControl />
				}
				@if (showDescription) {
					<div id="main-desc" brnFieldDescription>Description</div>
				}
				@if (showError) {
					<div id="main-error" brnFieldError>Error</div>
				}
			</div>`,
			{ imports, componentProperties: { ...shown, control } },
		);
		await settle(fixture);
		expect(container.querySelector('#main-label')).toHaveAttribute('for', 'dynamic-input');
		expect(container.querySelector('#dynamic-input')).toHaveAttribute('aria-labelledby', 'main-label');
		expect(container.querySelector('#dynamic-input')).toHaveAttribute('aria-describedby', 'main-desc main-error');
		expect(container.querySelector('#main-desc')).not.toBeNull();
		expect(container.querySelector('#main-error')).not.toBeNull();

		await rerender({
			componentProperties: { showLabel: false, showInput: false, showDescription: false, showError: false, control },
		});
		await fixture.whenStable();
		expect(container.querySelector('#main-label')).toBeNull();
		expect(container.querySelector('#dynamic-input')).toBeNull();
		expect(container.querySelector('#main-desc')).toBeNull();
		expect(container.querySelector('#main-error')).toBeNull();

		await rerender({ componentProperties: { ...shown, showDescription: false, showError: false, control } });
		await settle(fixture);
		expect(container.querySelector('#main-label')).toHaveAttribute('for', 'dynamic-input');
		expect(container.querySelector('#dynamic-input')).toHaveAttribute('aria-labelledby', 'main-label');
		expect(container.querySelector('#dynamic-input')).not.toHaveAttribute('aria-describedby');
	});

	it('should handle complex validation scenarios [ngfld-90]', async () => {
		const passwordControl = new FormControl('', [
			Validators.required,
			Validators.minLength(8),
			Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
		]);
		const { container, fixture } = await render(
			`<div brnField validationMode="onBlur">
				<label brnFieldLabel>Password</label>
				<input [formControl]="passwordControl" brnFieldControl type="password" />
				<div brnFieldDescription>Password must meet security requirements</div>
				<div id="pwd-required" brnFieldError match="required">Password is required</div>
				<div id="pwd-minlength" brnFieldError match="minlength">Password must be at least 8 characters</div>
				<div id="pwd-pattern" brnFieldError match="pattern">Password must contain uppercase, lowercase, and number</div>
			</div>`,
			{ imports, componentProperties: { passwordControl } },
		);
		const reqEl = container.querySelector<HTMLElement>('#pwd-required');
		const minEl = container.querySelector<HTMLElement>('#pwd-minlength');
		const patEl = container.querySelector<HTMLElement>('#pwd-pattern');
		expect(reqEl).toHaveAttribute('hidden');
		expect(minEl).toHaveAttribute('hidden');
		expect(patEl).toHaveAttribute('hidden');

		passwordControl.markAsTouched();
		await settle(fixture);
		expect(reqEl).not.toHaveAttribute('hidden');
		expect(minEl).toHaveAttribute('hidden');
		expect(patEl).toHaveAttribute('hidden');

		passwordControl.setValue('abc');
		await settle(fixture);
		expect(minEl).not.toHaveAttribute('hidden');
		await hides(fixture, reqEl);

		passwordControl.setValue('abcdefgh');
		await settle(fixture);
		expect(patEl).not.toHaveAttribute('hidden');
		await hides(fixture, minEl);

		passwordControl.setValue('Password123');
		await settle(fixture);
		await hides(fixture, reqEl);
		await hides(fixture, minEl);
		await hides(fixture, patEl);
	});

	it('should handle async validation with proper status updates [ngfld-91]', async () => {
		const release = vi.fn<(errors: ValidationErrors | null) => void>();
		const usernameControl = new FormControl('', {
			asyncValidators: [
				(control): Promise<ValidationErrors | null> =>
					new Promise((resolve) => {
						release.mockImplementation(() => {
							resolve(control.value === 'taken' ? { usernameTaken: true } : null);
						});
					}),
			],
		});
		const { fixture } = await render(
			`<div brnField validationMode="onBlur" #field="brnField" data-testid="field">
				<label brnFieldLabel>Username</label>
				<input [formControl]="usernameControl" brnFieldControl />
				<div brnFieldDescription>Choose a unique username</div>
				<div brnFieldError match="usernameTaken" data-testid="error">Username is already taken</div>
				<output data-testid="kind">{{ field.validity().kind }}</output>
			</div>`,
			{ imports, componentProperties: { usernameControl } },
		);
		const formField = screen.getByTestId('field');
		const input = screen.getByRole('textbox');

		usernameControl.setValue('checking');
		usernameControl.markAsTouched();
		await settle(fixture);
		expect(usernameControl.pending).toBe(true);
		expect(screen.getByTestId('kind')).toHaveTextContent('pending');
		expect(formField).not.toHaveAttribute('data-pending');
		expect(input).not.toHaveAttribute('data-pending');
		expect(formField).not.toHaveAttribute('data-valid');
		expect(formField).not.toHaveAttribute('data-invalid');
		expect(input).not.toHaveAttribute('data-valid');
		expect(input).not.toHaveAttribute('data-invalid');

		release(null);
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(formField).toHaveAttribute('data-valid', '');
		});
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');

		usernameControl.setValue('taken');
		await settle(fixture);
		release(null);
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(formField).toHaveAttribute('data-invalid', '');
		});
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
	});

	it('should work with external disabled control [ngfld-92]', async () => {
		const control = new FormControl('test');
		const { rerender, fixture } = await render(
			`<div brnField>
				<label brnFieldLabel>External Control</label>
				<input [disabled]="isDisabled" [formControl]="control" brnFieldControl />
				<div brnFieldDescription>This can be disabled externally</div>
			</div>`,
			{ imports, componentProperties: { isDisabled: false, control } },
		);
		const input = screen.getByRole('textbox');
		expect(input).not.toHaveAttribute('data-disabled');
		expect(input).not.toHaveAttribute('disabled');

		await rerender({ componentProperties: { isDisabled: true, control } });
		await settle(fixture);
		expect(input).toHaveAttribute('data-disabled', '');
		expect(input).toHaveAttribute('disabled');

		await rerender({ componentProperties: { isDisabled: false, control } });
		control.disable();
		await settle(fixture);
		expect(input).toHaveAttribute('data-disabled', '');
		expect(input).toHaveAttribute('disabled');
	});

	it('should clean up all registrations on component destroy [ngfld-93]', async () => {
		const control = new FormControl('', [Validators.required]);
		control.markAsTouched();
		const { container, rerender, fixture } = await render(
			`<div brnField validationMode="onBlur" data-testid="field">
				@if (showComponents) {
					<label id="cleanup-label" brnFieldLabel>Label</label>
					<input id="cleanup-input" [formControl]="control" brnFieldControl />
					<div id="cleanup-desc" brnFieldDescription>Description</div>
					<div id="cleanup-error" brnFieldError>Error</div>
				}
			</div>`,
			{ imports, componentProperties: { showComponents: true, control } },
		);
		await settle(fixture);
		expect(container.querySelector('#cleanup-label')).toHaveAttribute('for', 'cleanup-input');
		expect(container.querySelector('#cleanup-input')).toHaveAttribute('aria-labelledby', 'cleanup-label');
		expect(container.querySelector('#cleanup-input')).toHaveAttribute('aria-describedby', 'cleanup-desc cleanup-error');
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid', '');

		await rerender({ componentProperties: { showComponents: false, control } });
		await fixture.whenStable();
		expect(container.querySelector('#cleanup-label')).toBeNull();
		expect(container.querySelector('#cleanup-input')).toBeNull();
		expect(container.querySelector('#cleanup-desc')).toBeNull();
		expect(container.querySelector('#cleanup-error')).toBeNull();

		await rerender({ componentProperties: { showComponents: true, control } });
		await settle(fixture);
		expect(container.querySelector('#cleanup-label')).toHaveAttribute('for', 'cleanup-input');
		expect(container.querySelector('#cleanup-input')).toHaveAttribute('aria-labelledby', 'cleanup-label');
		expect(container.querySelector('#cleanup-input')).toHaveAttribute('aria-describedby', 'cleanup-desc cleanup-error');
	});
});
