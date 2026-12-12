import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { itemsOf } from '@spartan-ng/brain/testing';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCheckboxImports } from '../index';

const imports = [...BrnFieldImports, ...BrnCheckboxImports];

const DISABLERS = {
	field: (inner: string) => `<div brnField [disabled]="off()" data-testid="field">${inner}</div>`,
	fieldset: (inner: string) =>
		`<fieldset brnFieldset [disabled]="off()"><div brnField data-testid="field">${inner}</div></fieldset>`,
} as const;

function errorWhenChecked(value: unknown): string | null {
	return value === true ? 'error' : null;
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			@if (unchecked()) {
				<brn-checkbox [checked]="false" />
			} @else {
				<brn-checkbox [checked]="true" />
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
				<brn-checkbox />
			}
		</div>
	`,
})
class CheckboxesHost {
	public readonly firstMounted = signal(true);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onChange" [validate]="validateSpy" name="terms">
			<brn-checkbox [checked]="checked()" (checkedChange)="checked.set($event)" />
		</div>
		<button type="button" (click)="checked.set(!checked())">Toggle externally</button>
	`,
})
class ExternalToggleHost {
	public readonly checked = signal(false);
	public readonly validateSpy = vi.fn(errorWhenChecked);
}

describe('BrnCheckbox in the field parts, Base UI CheckboxRoot', () => {
	describe('Form', () => {
		it('clears external errors on change [cb-44]', async () => {
			const { fixture } = await render(
				`<form brnForm [errors]="errors">
					<div brnField name="test" data-testid="field">
						<brn-checkbox />
						<div brnFieldError data-testid="error"></div>
					</div>
				</form>`,
				{ imports, componentProperties: { errors: { test: 'test' } } },
			);

			const checkbox = screen.getByRole('checkbox');

			expect(checkbox).toHaveAttribute('aria-invalid', 'true');
			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
			expect(screen.getByTestId('error')).toHaveTextContent('test');

			fireEvent.click(checkbox);
			await fixture.whenStable();

			expect(checkbox).not.toHaveAttribute('aria-invalid');
			await waitFor(() => expect(screen.getByTestId('error')).toHaveAttribute('hidden'));
		});
	});

	describe('Field', () => {
		it('should receive disabled prop from Field.Root [cb-61]', async () => {
			await render(`<div brnField disabled><brn-checkbox /></div>`, { imports });

			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-disabled', 'true');
		});

		it('should receive name prop from Field.Root [cb-62]', async () => {
			await render(`<div brnField name="field-checkbox"><brn-checkbox /></div>`, { imports });

			const [, input] = itemsOf(
				screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true }),
				2,
				'screen.getAllByRole<HTMLInputElement>("checkbox", { hidden: true })',
			);
			expect(input.tagName).toBe('INPUT');
			expect(input).toHaveAttribute('name', 'field-checkbox');
		});

		it('clears [data-filled] when a controlled checkbox remounts unchecked [cb-67]', async () => {
			const { fixture } = await render(RemountHost);
			await fixture.whenStable();

			const root = screen.getByTestId('root');
			const first = screen.getByRole('checkbox');
			expect(root).toHaveAttribute('data-filled', '');

			fireEvent.click(screen.getByText('clear'));
			await fixture.whenStable();

			expect(screen.getByRole('checkbox')).not.toBe(first);
			expect(root).not.toHaveAttribute('data-filled');
		});

		it('is removed when the focused checkbox unmounts [cb-72]', async () => {
			const { fixture } = await render(CheckboxesHost);

			screen.getByRole('checkbox').focus();
			await fixture.whenStable();

			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

			fixture.componentInstance.firstMounted.set(false);
			await fixture.whenStable();

			expect(screen.queryByRole('checkbox')).toBe(null);
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
		});

		it('prop: validationMode=onSubmit [cb-76]', async () => {
			const { fixture } = await render(
				`<form brnForm>
					<div brnField>
						<brn-checkbox required />
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports },
			);

			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).not.toHaveAttribute('aria-invalid');

			fireEvent.click(checkbox);
			await fixture.whenStable();
			expect(checkbox).toHaveAttribute('data-checked', '');
			fireEvent.click(checkbox);
			await fixture.whenStable();
			expect(checkbox).toHaveAttribute('data-unchecked', '');
			expect(checkbox).not.toHaveAttribute('aria-invalid');

			fireEvent.click(screen.getByText('submit'));
			await fixture.whenStable();
			expect(checkbox).toHaveAttribute('aria-invalid', 'true');

			fireEvent.click(checkbox);
			await fixture.whenStable();
			expect(checkbox).toHaveAttribute('data-checked', '');
			expect(checkbox).not.toHaveAttribute('aria-invalid');

			fireEvent.click(checkbox);
			await fixture.whenStable();
			expect(checkbox).toHaveAttribute('data-unchecked', '');
			expect(checkbox).toHaveAttribute('aria-invalid');

			fireEvent.click(checkbox);
			await fixture.whenStable();
			expect(checkbox).toHaveAttribute('data-checked', '');
			expect(checkbox).not.toHaveAttribute('aria-invalid');
		});

		it('props: validationMode=onChange [cb-77]', async () => {
			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validate"><brn-checkbox /></div>`,
				{ imports, componentProperties: { validate: errorWhenChecked } },
			);

			const button = screen.getByRole('checkbox');

			expect(button).not.toHaveAttribute('aria-invalid');

			fireEvent.click(button);
			await fixture.whenStable();

			expect(button).toHaveAttribute('aria-invalid', 'true');
		});

		it('validates once when changed by the user [cb-78]', async () => {
			const user = userEvent.setup();
			const validate = vi.fn((_value: unknown) => null);

			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validate"><brn-checkbox /></div>`,
				{ imports, componentProperties: { validate } },
			);

			await user.click(screen.getByRole('checkbox'));
			await fixture.whenStable();

			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toBe(true);
		});

		it('revalidates when a controlled value changes externally [cb-79]', async () => {
			const { fixture } = await render(ExternalToggleHost);
			await fixture.whenStable();
			const validateSpy = fixture.componentInstance.validateSpy;

			const button = screen.getByRole('checkbox');
			const toggle = screen.getByText('Toggle externally');

			expect(button).not.toHaveAttribute('aria-invalid');
			const initialCallCount = validateSpy.mock.calls.length;

			fireEvent.click(toggle);
			await fixture.whenStable();

			expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
			expect(validateSpy.mock.lastCall?.[0]).toBe(true);
			expect(button).toHaveAttribute('aria-invalid', 'true');
		});

		it('prop: validationMode=onBlur [cb-80]', async () => {
			const { fixture } = await render(
				`<div brnField validationMode="onBlur" [validate]="validate">
					<brn-checkbox />
					<div brnFieldError data-testid="error"></div>
				</div>`,
				{ imports, componentProperties: { validate: errorWhenChecked } },
			);

			const button = screen.getByRole('checkbox');

			expect(button).not.toHaveAttribute('aria-invalid');

			button.focus();
			fireEvent.click(button);
			await fixture.whenStable();
			expect(button).not.toHaveAttribute('aria-invalid');
			button.blur();
			await fixture.whenStable();

			expect(button).toHaveAttribute('aria-invalid', 'true');
		});

		it('[data-valid] [cb-75]', async () => {
			const { fixture } = await render(`<div brnField validationMode="onBlur"><brn-checkbox required /></div>`, {
				imports,
			});

			const button = screen.getByRole('checkbox');

			expect(button).not.toHaveAttribute('data-valid');
			expect(button).not.toHaveAttribute('data-invalid');

			fireEvent.click(button);
			button.focus();
			button.blur();
			await fixture.whenStable();

			expect(button).toHaveAttribute('data-valid', '');
			expect(button).not.toHaveAttribute('data-invalid');
		});
	});

	describe('disabled by its field after it rendered', () => {
		it.each(['field', 'fieldset'] as const)('follows a %s that is disabled and enabled again', async (by) => {
			const off = signal(false);
			const { fixture } = await render(DISABLERS[by]('<label data-testid="label"><brn-checkbox /> Accept</label>'), {
				imports,
				componentProperties: { off },
			});
			const checkbox = screen.getByRole('checkbox');

			checkbox.focus();
			await fixture.whenStable();
			expect(checkbox).toHaveAttribute('data-focused', '');

			expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'false');

			off.set(true);
			await fixture.whenStable();
			expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'true');
			expect(checkbox).toHaveAttribute('data-disabled', '');
			expect(checkbox).not.toHaveAttribute('data-focused');

			off.set(false);
			await fixture.whenStable();
			expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'false');
			expect(checkbox).not.toHaveAttribute('data-disabled');
			fireEvent.click(checkbox);
			await fixture.whenStable();
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
		});
	});
});
