import type { ComponentFixture } from '@angular/core/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnFieldImports, type BrnFieldValidityData } from '../index';

const imports = [...BrnFieldImports];

const ON_BLUR_REQUIRED = `
	<div brnField validationMode="onBlur">
		<input brnFieldControl data-testid="control" required />
	</div>
`;

function change(control: HTMLElement, value: string): void {
	fireEvent.input(control, { target: { value } });
}

function tooShort(value: unknown): string | null {
	return String(value).length < 3 ? 'error' : null;
}

async function settled(fixture: ComponentFixture<unknown>): Promise<void> {
	await new Promise<void>((resolve) => {
		setTimeout(resolve);
	});
	await fixture.whenStable();
}

describe('BrnField, Base UI FieldRoot: prop validationMode', () => {
	describe('onSubmit', () => {
		it('should validate the field on submit [fld-120]', async () => {
			const validate = () => 'error';
			await render(
				`<form brnForm>
					<div brnField [validate]="validate">
						<input brnFieldControl />
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validate } },
			);
			const error = screen.getByTestId('error');
			expect(error).toHaveAttribute('hidden');
			expect(error).not.toHaveTextContent('error');

			fireEvent.click(screen.getByText('submit'));

			expect(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('error');
		});

		it('revalidates on change [fld-121]', async () => {
			await render(
				`<form brnForm>
					<div brnField>
						<input brnFieldControl type="url" required value="" />
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports },
			);
			const control = screen.getByRole<HTMLInputElement>('textbox');
			const error = screen.getByTestId('error');
			expect(error).toHaveAttribute('hidden');

			fireEvent.click(screen.getByText('submit'));
			expect(error).not.toHaveAttribute('hidden');

			change(control, 'http://example');
			expect(error).toHaveAttribute('hidden');
		});
	});

	describe('onChange', () => {
		it('validates the field on change [fld-122]', async () => {
			await render(
				`<div brnField validationMode="onChange" [validate]="tooShort">
					<input brnFieldControl />
					<div brnFieldError data-testid="error"></div>
				</div>`,
				{ imports, componentProperties: { tooShort } },
			);
			const control = screen.getByRole<HTMLInputElement>('textbox');
			expect(screen.getByTestId('error')).toHaveAttribute('hidden');

			change(control, 't');

			expect(control).toHaveAttribute('data-invalid', '');
			expect(control).toHaveAttribute('aria-invalid', 'true');
		});
	});

	describe('onBlur', () => {
		it('validates the field on blur [fld-123]', async () => {
			await render(
				`<div brnField validationMode="onBlur" [validate]="tooShort">
					<input brnFieldControl />
					<div brnFieldError data-testid="error"></div>
				</div>`,
				{ imports, componentProperties: { tooShort } },
			);
			const control = screen.getByRole<HTMLInputElement>('textbox');
			expect(screen.getByTestId('error')).toHaveAttribute('hidden');

			change(control, 't');
			expect(control).not.toHaveAttribute('data-invalid');

			fireEvent.blur(control);
			expect(control).toHaveAttribute('data-invalid', '');
			expect(control).toHaveAttribute('aria-invalid', 'true');
		});

		it('should not mark invalid if `valueMissing` is the only error and not yet dirtied [fld-124]', async () => {
			await render(ON_BLUR_REQUIRED, { imports });
			const control = screen.getByTestId('control');

			fireEvent.focus(control);
			fireEvent.blur(control);

			expect(control).toHaveAttribute('data-touched', '');
			expect(control).not.toHaveAttribute('data-invalid');
			expect(control).not.toHaveAttribute('aria-invalid');
		});

		it('does not publish errors while `valueMissing` is suppressed [fld-125]', async () => {
			const handleValidity = vi.fn((_data: BrnFieldValidityData): string => '');
			await render(
				`<div brnField validationMode="onBlur">
					<input brnFieldControl data-testid="control" required />
					<ng-template brnFieldValidity let-validity>{{ handleValidity(validity) }}</ng-template>
				</div>`,
				{ imports, componentProperties: { handleValidity } },
			);
			const control = screen.getByTestId('control');

			fireEvent.focus(control);
			fireEvent.blur(control);

			const latest = handleValidity.mock.lastCall?.[0];
			expect(latest?.validity.valid).toBe(true);
			expect(latest?.errors).toEqual([]);
			expect(latest?.error).toBe('');
		});

		it('should mark invalid if `valueMissing` is the only error and dirtied [fld-126]', async () => {
			await render(ON_BLUR_REQUIRED, { imports });
			const control = screen.getByTestId('control');

			fireEvent.focus(control);
			change(control, 'a');
			change(control, '');
			fireEvent.blur(control);

			expect(control).toHaveAttribute('data-invalid', '');
			expect(control).toHaveAttribute('aria-invalid', 'true');
		});

		it('supports async validation [fld-127]', async () => {
			const validate = () => Promise.resolve('error');
			await render(
				`<div brnField validationMode="onBlur" [validate]="validate">
					<input brnFieldControl />
					<div brnFieldError data-testid="error"></div>
				</div>`,
				{ imports, componentProperties: { validate } },
			);
			const control = screen.getByRole('textbox');
			const error = screen.getByTestId('error');
			expect(error).toHaveAttribute('hidden');

			fireEvent.focus(control);
			fireEvent.blur(control);

			await expect.element(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('error');
		});

		it('ignores stale async validation results [fld-128]', async () => {
			const resolvers: Record<string, (value: string | null) => void> = {};
			const validate = vi.fn(
				(value: unknown) =>
					new Promise<string | null>((resolve) => {
						resolvers[String(value)] = resolve;
					}),
			);
			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validate">
					<input brnFieldControl />
					<div brnFieldError data-testid="error"></div>
				</div>`,
				{ imports, componentProperties: { validate } },
			);
			const control = screen.getByRole<HTMLInputElement>('textbox');
			const error = screen.getByTestId('error');

			change(control, 'old');
			change(control, 'new');
			expect(validate).toHaveBeenCalledTimes(2);

			expect(resolvers['new']).toBeDefined();
			resolvers['new']?.(null);
			await settled(fixture);

			expect(error).toHaveAttribute('hidden');
			expect(control).not.toHaveAttribute('aria-invalid');

			resolvers['old']?.('old error');
			await settled(fixture);

			expect(error).toHaveAttribute('hidden');
			expect(error).not.toHaveTextContent('old error');
			expect(control).not.toHaveAttribute('aria-invalid');
		});

		it('should apply [data-field] style hooks to field components [fld-129]', async () => {
			const { fixture } = await render(
				`<div brnField validationMode="onBlur">
					<label brnFieldLabel data-testid="label">Label</label>
					<p brnFieldDescription data-testid="description">Description</p>
					<div brnFieldError data-testid="error"></div>
					<input brnFieldControl data-testid="control" required />
				</div>`,
				{ imports },
			);
			const control = screen.getByTestId<HTMLInputElement>('control');
			const label = screen.getByTestId('label');
			const description = screen.getByTestId('description');
			const error = screen.getByTestId('error');

			expect(control).not.toHaveAttribute('data-valid');
			expect(label).not.toHaveAttribute('data-valid');
			expect(description).not.toHaveAttribute('data-valid');
			expect(error).toHaveAttribute('hidden');

			fireEvent.focus(control);
			change(control, 'a');
			change(control, '');
			fireEvent.blur(control);

			expect(error).not.toHaveAttribute('hidden');
			expect(control).toHaveAttribute('data-invalid', '');
			expect(label).toHaveAttribute('data-invalid', '');
			expect(description).toHaveAttribute('data-invalid', '');
			expect(error).toHaveAttribute('data-invalid', '');

			control.value = 'value';
			control.focus();
			control.blur();
			await fixture.whenStable();

			expect(control).toHaveAttribute('data-valid', '');
			expect(label).toHaveAttribute('data-valid', '');
			expect(description).toHaveAttribute('data-valid', '');
			expect(error).toHaveAttribute('hidden');
		});

		describe('revalidation', () => {
			it('revalidates on change for `valueMissing` [fld-130]', async () => {
				await render(
					`<div brnField validationMode="onBlur">
						<input brnFieldControl required />
						<div brnFieldError data-testid="error"></div>
					</div>`,
					{ imports },
				);
				const control = screen.getByRole('textbox');
				expect(screen.getByTestId('error')).toHaveAttribute('hidden');

				fireEvent.focus(control);
				change(control, 't');
				fireEvent.blur(control);
				expect(control).not.toHaveAttribute('aria-invalid', 'true');

				fireEvent.focus(control);
				change(control, '');
				fireEvent.blur(control);
				expect(control).toHaveAttribute('aria-invalid');
			});

			it('handles both `required` and `typeMismatch` [fld-131]', async () => {
				await render(
					`<div brnField validationMode="onBlur">
						<input brnFieldControl type="email" required />
						<div brnFieldError data-testid="error"></div>
					</div>`,
					{ imports },
				);
				const control = screen.getByRole('textbox');
				expect(screen.getByTestId('error')).toHaveAttribute('hidden');

				fireEvent.focus(control);
				fireEvent.blur(control);
				expect(control).not.toHaveAttribute('aria-invalid');

				fireEvent.focus(control);
				change(control, 'tt');
				fireEvent.blur(control);
				expect(control).toHaveAttribute('aria-invalid', 'true');

				fireEvent.focus(control);
				change(control, '');
				fireEvent.blur(control);
				expect(control).toHaveAttribute('aria-invalid', 'true');

				fireEvent.focus(control);
				change(control, 'email@email.com');
				fireEvent.blur(control);
				expect(control).not.toHaveAttribute('aria-invalid');
			});

			it('revalidates on change when clearing a type mismatch leaves only `valueMissing` [fld-132]', async () => {
				await render(
					`<div brnField validationMode="onBlur">
						<input brnFieldControl type="email" required data-testid="control" />
						<div brnFieldError match="typeMismatch" data-testid="type-error">Invalid email</div>
						<div brnFieldError match="valueMissing" data-testid="required-error">Required</div>
					</div>`,
					{ imports },
				);
				const control = screen.getByTestId('control');

				fireEvent.focus(control);
				change(control, 'invalid');
				fireEvent.blur(control);

				expect(screen.getByTestId('type-error')).not.toHaveAttribute('hidden');
				expect(screen.getByTestId('required-error')).toHaveAttribute('hidden');

				fireEvent.focus(control);
				change(control, '');

				expect(screen.getByTestId('type-error')).toHaveAttribute('hidden');
				expect(screen.getByTestId('required-error')).not.toHaveAttribute('hidden');
			});

			it('clears valueMissing on change but defers other native errors like typeMismatch until blur when both are active [fld-133]', async () => {
				await render(
					`<div brnField validationMode="onBlur">
						<input brnFieldControl type="email" required data-testid="control" />
						<div brnFieldError data-testid="error"></div>
					</div>`,
					{ imports },
				);
				const control = screen.getByTestId('control');
				const error = screen.getByTestId('error');

				fireEvent.focus(control);
				fireEvent.blur(control);
				expect(control).not.toHaveAttribute('aria-invalid', 'true');
				expect(error).toHaveAttribute('hidden');

				fireEvent.focus(control);
				change(control, 'a');
				change(control, '');
				fireEvent.blur(control);
				expect(control).toHaveAttribute('aria-invalid', 'true');
				expect(error).not.toHaveAttribute('hidden');

				fireEvent.focus(control);
				change(control, 't');
				expect(control).not.toHaveAttribute('aria-invalid', 'true');
				expect(error).toHaveAttribute('hidden');

				fireEvent.blur(control);
				expect(control).toHaveAttribute('aria-invalid', 'true');
				expect(error).not.toHaveAttribute('hidden');
				expect(error.textContent?.trim()).not.toBe('');

				fireEvent.focus(control);
				change(control, 'test@example.com');
				expect(control).not.toHaveAttribute('aria-invalid', 'true');
				expect(error).toHaveAttribute('hidden');

				fireEvent.blur(control);
				expect(control).not.toHaveAttribute('aria-invalid', 'true');
				expect(error).toHaveAttribute('hidden');
			});
		});

		describe('computed validity state', () => {
			it('should not mark field as invalid for valueMissing if not dirty [fld-134]', async () => {
				await render(ON_BLUR_REQUIRED, { imports });
				const control = screen.getByTestId<HTMLInputElement>('control');

				fireEvent.focus(control);
				fireEvent.blur(control);

				expect(control.validity.valueMissing).toBe(true);
				expect(control).not.toHaveAttribute('data-invalid');
				expect(control).not.toHaveAttribute('aria-invalid');
			});

			it('should mark field as invalid for valueMissing if dirty [fld-135]', async () => {
				await render(ON_BLUR_REQUIRED, { imports });
				const control = screen.getByTestId('control');

				fireEvent.focus(control);
				change(control, 'a');
				change(control, '');
				fireEvent.blur(control);

				expect(control).toHaveAttribute('data-invalid', '');
				expect(control).toHaveAttribute('aria-invalid', 'true');
			});

			it('should mark field as invalid for other errors (e.g., typeMismatch) even if not dirty [fld-136]', async () => {
				await render(
					`<div brnField validationMode="onBlur">
						<input brnFieldControl data-testid="control" type="email" value="not_an_email@" />
					</div>`,
					{ imports },
				);
				const control = screen.getByTestId('control');

				fireEvent.focus(control);
				fireEvent.blur(control);

				expect(control).not.toHaveAttribute('data-dirty');
				expect(control).toHaveAttribute('data-invalid', '');
				expect(control).toHaveAttribute('aria-invalid', 'true');
			});
		});
	});
});
