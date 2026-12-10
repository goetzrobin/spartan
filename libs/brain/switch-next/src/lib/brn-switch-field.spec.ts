import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnFieldImports, type BrnFieldValidationMode } from '@spartan-ng/brain/field-next';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnSwitchImports } from '../index';

const imports = [...BrnFieldImports, ...BrnSwitchImports];

const DISABLERS = {
	field: (inner: string) => `<div brnField [disabled]="off()" data-testid="field">${inner}</div>`,
	fieldset: (inner: string) =>
		`<fieldset brnFieldset [disabled]="off()"><div brnField data-testid="field">${inner}</div></fieldset>`,
} as const;

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (submit)="submitSpy($event)">
			<div brnField name="notifications">
				<brn-switch required aria-describedby="external-description" (checkedChangeDetails)="changed($event)" />
				<p brnFieldDescription data-testid="description">Choose a setting</p>
				<div brnFieldError match="valueMissing" data-testid="error">required</div>
			</div>
			<button type="submit">Submit</button>
			<button type="reset">Reset</button>
		</form>
	`,
})
class ValidationPropsHost {
	public readonly cancelChanges = signal(true);
	public readonly submitSpy = vi.fn((event: Event) => {
		event.preventDefault();
	});

	public changed(details: BrnFormControlChangeDetails<boolean>): void {
		if (this.cancelChanges()) details.cancel();
	}
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			@if (unchecked()) {
				<brn-switch [checked]="false" />
			} @else {
				<brn-switch [checked]="true" />
			}
			<button type="button" (click)="unchecked.set(true)">clear</button>
		</div>
	`,
})
class RemountHost {
	public readonly unchecked = signal(false);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			@if (firstMounted()) {
				<brn-switch data-testid="first" />
			}
		</div>
	`,
})
class SwitchesHost {
	public readonly firstMounted = signal(true);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onChange" [validate]="validateSpy" name="newsletters">
			<brn-switch [checked]="checked()" (checkedChange)="checked.set($event)" />
		</div>
		<button type="button" (click)="checked.set(!checked())">Toggle externally</button>
	`,
})
class ExternalToggleHost {
	public readonly checked = signal(false);
	public readonly validateSpy = vi.fn((value: unknown) => (value === true ? 'error' : null));
}

@Component({
	selector: 'brn-switch-reactive-field-host',
	imports: [BrnFieldImports, BrnSwitchImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div brnField [validationMode]="mode()">
				<brn-switch formControlName="test" />
				<div brnFieldError data-testid="error">Test switch must be enabled.</div>
			</div>
			<button type="button" (click)="form.markAllAsTouched()">Validate</button>
			<button type="submit">Submit</button>
		</form>
	`,
})
class ReactiveFieldHost {
	public readonly mode = input<BrnFieldValidationMode | null>(null);
	public readonly form = inject(FormBuilder).group({ test: [false, Validators.requiredTrue] });
}

describe('BrnSwitch in the field parts, Base UI SwitchRoot', () => {
	describe('Form', () => {
		it('preserves Field validation props through canceled changes, submit, and reset [sw-37]', async () => {
			const user = userEvent.setup();
			const { fixture } = await render(ValidationPropsHost);
			const host = fixture.componentInstance;

			const switchElement = screen.getByRole('switch');
			const description = screen.getByTestId('description');
			expect(description.id).not.toBe('');
			expect(switchElement).toHaveAttribute('aria-describedby', `external-description ${description.id}`);

			await user.click(switchElement);
			expect(switchElement).toHaveAttribute('aria-checked', 'false');

			await user.click(screen.getByRole('button', { name: 'Submit' }));
			expect(host.submitSpy).not.toHaveBeenCalled();
			expect(switchElement).toHaveAttribute('aria-invalid', 'true');
			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
			expect(screen.getByTestId('error')).toHaveTextContent('required');

			host.cancelChanges.set(false);
			await user.click(switchElement);
			expect(switchElement).toHaveAttribute('aria-checked', 'true');
			expect(switchElement).not.toHaveAttribute('aria-invalid');
			await user.click(screen.getByRole('button', { name: 'Submit' }));
			expect(host.submitSpy).toHaveBeenCalledTimes(1);

			await user.click(screen.getByRole('button', { name: 'Reset' }));
			await fixture.whenStable();
			expect(switchElement).toHaveAttribute('aria-checked', 'true');
			expect(switchElement).not.toHaveAttribute('aria-invalid');
			expect(switchElement).toHaveAttribute('aria-describedby', `external-description ${description.id}`);
		});

		it('clears external errors on change [sw-47]', async () => {
			const { fixture } = await render(
				`<form brnForm [errors]="errors">
					<div brnField name="test" data-testid="field">
						<brn-switch />
						<div brnFieldError data-testid="error"></div>
					</div>
				</form>`,
				{ imports, componentProperties: { errors: { test: 'test' } } },
			);

			const switchElement = screen.getByRole('switch');

			expect(switchElement).toHaveAttribute('aria-invalid', 'true');
			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
			expect(screen.getByTestId('error')).toHaveTextContent('test');

			fireEvent.click(switchElement);
			await fixture.whenStable();

			expect(switchElement).not.toHaveAttribute('aria-invalid');
			await waitFor(() => expect(screen.getByTestId('error')).toHaveAttribute('hidden'));
		});
	});

	describe('Field', () => {
		it('should receive disabled prop from Field.Root [sw-48]', async () => {
			await render(`<div brnField disabled><brn-switch /></div>`, { imports });

			const switchElement = screen.getByRole('switch');
			expect(switchElement).toHaveAttribute('data-disabled');
			expect(switchElement).toBeDisabled();
		});

		it('should receive name prop from Field.Root [sw-49]', async () => {
			await render(`<div brnField name="field-switch"><brn-switch /></div>`, { imports });

			const input = screen.getByRole('checkbox', { hidden: true });
			expect(input).toHaveAttribute('name', 'field-switch');
		});

		it('clears [data-filled] when a controlled switch remounts unchecked [sw-53]', async () => {
			const { fixture } = await render(RemountHost);
			await fixture.whenStable();

			const root = screen.getByTestId('root');
			const first = screen.getByRole('switch');
			expect(root).toHaveAttribute('data-filled', '');

			fireEvent.click(screen.getByText('clear'));
			await fixture.whenStable();

			expect(screen.getByRole('switch')).not.toBe(first);
			expect(root).not.toHaveAttribute('data-filled');
		});

		it('is removed when the focused switch unmounts [sw-58]', async () => {
			const { fixture } = await render(SwitchesHost);

			screen.getByRole('switch').focus();
			await fixture.whenStable();

			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

			fixture.componentInstance.firstMounted.set(false);
			await fixture.whenStable();

			expect(screen.queryByRole('switch')).toBe(null);
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
		});

		it('prop: validationMode=onSubmit [sw-59]', async () => {
			const { fixture } = await render(
				`<form brnForm>
					<div brnField>
						<brn-switch required />
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports },
			);

			const button = screen.getByRole('switch');
			expect(button).not.toHaveAttribute('aria-invalid');

			fireEvent.click(screen.getByText('submit'));
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-invalid', 'true');
			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');

			fireEvent.click(button);
			await fixture.whenStable();
			expect(button).not.toHaveAttribute('aria-invalid');
			await waitFor(() => expect(screen.getByTestId('error')).toHaveAttribute('hidden'));

			fireEvent.click(button);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-invalid', 'true');
			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		});

		it('prop: validationMode=onChange [sw-60]', async () => {
			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validate"><brn-switch /></div>`,
				{ imports, componentProperties: { validate: (value: unknown) => (value === true ? 'error' : null) } },
			);

			const button = screen.getByRole('switch');

			expect(button).not.toHaveAttribute('aria-invalid');

			fireEvent.click(button);
			await fixture.whenStable();

			expect(button).toHaveAttribute('aria-invalid', 'true');
		});

		it('validates once when changed by the user [sw-61]', async () => {
			const user = userEvent.setup();
			const validate = vi.fn((_value: unknown) => null);

			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validate"><brn-switch /></div>`,
				{ imports, componentProperties: { validate } },
			);

			await user.click(screen.getByRole('switch'));
			await fixture.whenStable();

			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toBe(true);
		});

		it('revalidates when a controlled value changes externally [sw-62]', async () => {
			const { fixture } = await render(ExternalToggleHost);
			await fixture.whenStable();
			const validateSpy = fixture.componentInstance.validateSpy;

			const button = screen.getByRole('switch');
			const toggle = screen.getByText('Toggle externally');

			expect(button).not.toHaveAttribute('aria-invalid');
			const initialCallCount = validateSpy.mock.calls.length;

			fireEvent.click(toggle);
			await fixture.whenStable();

			expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
			expect(validateSpy.mock.lastCall?.[0]).toBe(true);
			expect(button).toHaveAttribute('aria-invalid', 'true');
		});

		it('prop: validationMode=onBlur [sw-63]', async () => {
			const { fixture } = await render(
				`<div brnField validationMode="onBlur" [validate]="validate">
					<brn-switch />
					<div brnFieldError data-testid="error"></div>
				</div>`,
				{ imports, componentProperties: { validate: (value: unknown) => (value === true ? 'error' : null) } },
			);

			const button = screen.getByRole('switch');

			expect(button).not.toHaveAttribute('aria-invalid');

			button.focus();
			fireEvent.click(button);
			await fixture.whenStable();
			expect(button).not.toHaveAttribute('aria-invalid');
			button.blur();
			await fixture.whenStable();

			expect(button).toHaveAttribute('aria-invalid', 'true');
		});

		it('when rendering a non-native label [sw-67]', async () => {
			const { fixture } = await render(
				`<div brnField>
					<span brnFieldLabel [nativeLabel]="false" data-testid="label"><brn-switch /></span>
				</div>`,
				{ imports },
			);
			await fixture.whenStable();

			const label = screen.getByTestId('label');
			const switchEl = screen.getByRole('switch');

			expect(label.getAttribute('for')).toBe(null);
			expect(label.getAttribute('id')).not.toBe(null);
			expect(label.getAttribute('id')).not.toBe('');

			expect(switchEl.getAttribute('aria-labelledby')).toBe(label.getAttribute('id'));
			expect(switchEl).toHaveAttribute('aria-checked', 'false');

			fireEvent.click(label);
			await fixture.whenStable();
			expect(switchEl).not.toHaveAttribute('aria-checked', 'true');
		});
	});

	describe('disabled by its field after it rendered', () => {
		it.each(['field', 'fieldset'] as const)('follows a %s that is disabled and enabled again', async (by) => {
			const off = signal(false);
			const { fixture } = await render(
				DISABLERS[by]('<label data-testid="label"><brn-switch /> Notifications</label>'),
				{ imports, componentProperties: { off } },
			);
			const switchElement = screen.getByRole('switch');

			switchElement.focus();
			await fixture.whenStable();
			expect(switchElement).toHaveAttribute('data-focused', '');

			expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'false');

			off.set(true);
			await fixture.whenStable();
			expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'true');
			expect(switchElement).toHaveAttribute('data-disabled', '');
			expect(switchElement).not.toHaveAttribute('data-focused');

			off.set(false);
			await fixture.whenStable();
			expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'false');
			expect(switchElement).not.toHaveAttribute('data-disabled');
			fireEvent.click(switchElement);
			await fixture.whenStable();
			expect(switchElement).toHaveAttribute('aria-checked', 'true');
		});
	});

	describe('with a reactive form and the default validation mode', () => {
		it('shows neither the invalid state nor the error when the form is only touched, and both after a submit', async () => {
			const { fixture } = await render(ReactiveFieldHost);
			const control = screen.getByRole('switch');
			const error = screen.getByTestId('error');

			fireEvent.click(screen.getByText('Validate'));
			await fixture.whenStable();
			expect(control).not.toHaveAttribute('aria-invalid');
			expect(control).not.toHaveAttribute('data-matches-spartan-invalid');
			expect(error).toHaveAttribute('hidden');

			fireEvent.click(screen.getByText('Submit'));
			await fixture.whenStable();
			expect(control).toHaveAttribute('aria-invalid', 'true');
			expect(control).toHaveAttribute('data-matches-spartan-invalid', 'true');
			expect(error).not.toHaveAttribute('hidden');
		});

		it('shows the invalid state and the error together once touched with validationMode="onBlur"', async () => {
			const { fixture } = await render(ReactiveFieldHost, { inputs: { mode: 'onBlur' } });
			const control = screen.getByRole('switch');

			fireEvent.click(screen.getByText('Validate'));
			await fixture.whenStable();
			expect(control).toHaveAttribute('aria-invalid', 'true');
			expect(control).toHaveAttribute('data-matches-spartan-invalid', 'true');
			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		});
	});
});
