import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BrnCheckboxImports } from '@spartan-ng/brain/checkbox-next';
import { BrnRadioGroupImports } from '@spartan-ng/brain/radio-group-next';
import { BrnSwitchImports } from '@spartan-ng/brain/switch-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports, type BrnFormSubmitDetails } from '../index';

const imports = [...BrnFieldImports, ...BrnCheckboxImports, ...BrnRadioGroupImports, ...BrnSwitchImports];

const PARTS = `
	<input brnFieldControl data-testid="control" />
	<label brnFieldLabel data-testid="label"></label>
	<p brnFieldDescription data-testid="description"></p>
	<div brnFieldError data-testid="error"></div>
`;

const STYLED = ['root', 'control', 'label', 'description'] as const;

function change(control: HTMLElement, value: string): void {
	fireEvent.input(control, { target: { value } });
}

function submitSpy() {
	return vi.fn((_details: BrnFormSubmitDetails): void => undefined);
}

function lastValues(spy: ReturnType<typeof vi.fn>): unknown {
	return (spy.mock.lastCall?.[0] as { values: unknown } | undefined)?.values;
}

@Component({
	imports: [BrnFieldImports, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnFieldControl [ngModel]="value()" (ngModelChange)="value.set($event)" />
		</div>
		<button type="button" (click)="value.set('test')">change</button>
		<button type="button" (click)="value.set('')">reset</button>
	`,
})
class ExternalValueHost {
	public readonly value = signal('');
}

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			@if (mounted()) {
				<input brnFieldControl data-testid="control" [value]="value()" (valueChange)="value.set($event)" />
			}
		</div>
		<button type="button" (click)="mounted.set(!mounted())">toggle</button>
	`,
})
class ControlledRemountHost {
	public readonly value = signal('a');
	public readonly mounted = signal(true);
}

@Component({
	imports: [BrnFieldImports, BrnRadioGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			<div brnRadioGroup [value]="value()" (valueChange)="value.set($event)">
				<brn-radio value="a" />
				<brn-radio value="b" />
			</div>
		</div>
		<button type="button" (click)="value.set('a')">a</button>
		<button type="button" (click)="value.set('b')">b</button>
	`,
})
class ControlledRadioHost {
	public readonly value = signal<string | null>(null);
}

describe('BrnField, Base UI FieldRoot', () => {
	it('updates label association when replacing one control with another [fld-86]', async () => {
		const view = await render(
			`<div brnField>
				<label brnFieldLabel>Label</label>
				@if (showB) {
					<input brnFieldControl id="control-b" />
				} @else {
					<input brnFieldControl id="control-a" />
				}
			</div>`,
			{ imports, componentProperties: { showB: false } },
		);
		const label = screen.getByText('Label');
		expect(label).toHaveAttribute('for', 'control-a');

		await view.rerender({ componentProperties: { showB: true } });
		await expect.element(label).toHaveAttribute('for', 'control-b');
	});

	it('drops a stale explicit id when an id-less control replaces the control that owned it [fld-87]', async () => {
		const view = await render(
			`<div brnField>
				<label brnFieldLabel>Label</label>
				@if (swapped) {
					<input brnFieldControl data-testid="control" />
				} @else {
					<input brnFieldControl id="control" data-testid="control" />
				}
			</div>`,
			{ imports, componentProperties: { swapped: false } },
		);
		const label = screen.getByText('Label');
		expect(label).toHaveAttribute('for', 'control');

		await view.rerender({ componentProperties: { swapped: true } });
		await view.fixture.whenStable();

		const control = screen.getByTestId('control');
		expect(control.id).not.toBe('control');
		expect(control.id).not.toBe('');
		expect(label).toHaveAttribute('for', control.id);
	});

	it('re-associates the label when a CheckboxGroup is replaced by another control [fld-88]', async () => {
		const view = await render(
			`<div brnField>
				<label brnFieldLabel>Answer</label>
				@if (multi) {
					<div brnCheckboxGroup [allValues]="['a']"><brn-checkbox value="a" /></div>
				} @else {
					<input brnFieldControl data-testid="control" />
				}
			</div>`,
			{ imports, componentProperties: { multi: true } },
		);
		expect(screen.getByText('Answer')).not.toHaveAttribute('for');

		await view.rerender({ componentProperties: { multi: false } });
		await view.fixture.whenStable();

		const control = screen.getByTestId('control');
		expect(control.id).not.toBe('');
		expect(screen.getByText('Answer')).toHaveAttribute('for', control.id);
	});

	it('updates label associations when the control id changes [fld-89]', async () => {
		const view = await render(
			`<div brnField>
				<label brnFieldLabel>Label</label>
				<input brnFieldControl [id]="controlId" />
			</div>`,
			{ imports, componentProperties: { controlId: 'control-a' } },
		);
		const label = screen.getByText('Label');
		expect(label).toHaveAttribute('for', 'control-a');

		await view.rerender({ componentProperties: { controlId: 'control-b' } });
		await expect.element(label).toHaveAttribute('for', 'control-b');
	});

	it('falls back to a generated id when the control id is removed [fld-90]', async () => {
		const view = await render(
			`<div brnField>
				<label brnFieldLabel>Label</label>
				<input brnFieldControl [id]="controlId" />
			</div>`,
			{ imports, componentProperties: { controlId: 'control-a' as string | null } },
		);
		const label = screen.getByText('Label');
		const control = screen.getByRole('textbox');
		expect(label).toHaveAttribute('for', 'control-a');
		expect(control).toHaveAttribute('id', 'control-a');

		await view.rerender({ componentProperties: { controlId: null } });
		await view.fixture.whenStable();

		const updatedId = screen.getByRole('textbox').id;
		expect(updatedId).not.toBe('');
		expect(updatedId).not.toBe('control-a');
		expect(label).toHaveAttribute('for', updatedId);
	});

	describe('prop: disabled', () => {
		it('should add data-disabled style hook to all components [fld-98]', async () => {
			await render(
				`<div brnField data-testid="field" disabled>
					<input brnFieldControl data-testid="control" />
					<label brnFieldLabel data-testid="label"></label>
					<p brnFieldDescription data-testid="message"></p>
				</div>`,
				{ imports },
			);
			for (const part of ['field', 'control', 'label', 'message']) {
				expect(screen.getByTestId(part)).toHaveAttribute('data-disabled', '');
			}
		});

		it('keeps an explicitly invalid field marked invalid while disabled [fld-99]', async () => {
			await render(
				`<div brnField data-testid="field" disabled invalid>
					<input brnFieldControl data-testid="control" />
					<label brnFieldLabel data-testid="label"></label>
					<p brnFieldDescription data-testid="description"></p>
				</div>`,
				{ imports },
			);
			for (const part of ['field', 'control', 'label', 'description']) {
				expect(screen.getByTestId(part)).toHaveAttribute('data-invalid', '');
			}
			expect(screen.getByTestId('control')).not.toHaveAttribute('aria-invalid');
		});

		it('keeps a disabled field with form errors marked invalid [fld-100]', async () => {
			await render(
				`<form brnForm [errors]="{ name: 'Server error' }">
					<div brnField name="name" disabled>
						<input brnFieldControl data-testid="control" />
					</div>
				</form>`,
				{ imports },
			);
			const control = screen.getByTestId('control');
			expect(control).toHaveAttribute('data-invalid', '');
			expect(control).not.toHaveAttribute('aria-invalid');
		});
	});

	describe('prop: validate, form values', () => {
		it('receives the values of the rewritten controls as the 2nd argument', async () => {
			const validateSpy = vi.fn(() => null);
			const onSubmit = submitSpy();
			await render(
				`<form brnForm (formSubmit)="onSubmit($event)">
					<div brnField name="checkbox"><brn-checkbox defaultChecked /></div>
					<div brnField name="checkbox-group">
						<div brnCheckboxGroup [defaultValue]="['apple', 'banana']">
							<div brnFieldItem><brn-checkbox value="apple" /></div>
							<div brnFieldItem><brn-checkbox value="banana" /></div>
						</div>
					</div>
					<div brnField name="input" [validate]="validateSpy">
						<input brnFieldControl data-testid="input" type="url" value="https://base-ui.com" />
					</div>
					<div brnField name="radio-group">
						<div brnRadioGroup defaultValue="cats"><brn-radio value="cats" /></div>
					</div>
					<div brnField name="switch"><brn-switch [defaultChecked]="false" /></div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validateSpy, onSubmit } },
			);

			fireEvent.click(screen.getByText('submit'));

			expect(validateSpy.mock.calls.length).toBe(1);
			expect((validateSpy.mock.calls[0] as unknown[])[1]).toEqual({
				checkbox: true,
				'checkbox-group': ['apple', 'banana'],
				input: 'https://base-ui.com',
				'radio-group': 'cats',
				switch: false,
			});
			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		it('unmounted fields are excluded from the validate fn [fld-113]', async () => {
			const validateSpy = vi.fn(() => null);
			const onSubmit = submitSpy();
			const view = await render(
				`<form brnForm (formSubmit)="onSubmit($event)">
					@if (checked) {
						<div brnField name="input1"><input brnFieldControl value="one" /></div>
					}
					<div brnField name="input2" [validate]="validateSpy"><input brnFieldControl value="two" /></div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validateSpy, onSubmit, checked: true } },
			);

			fireEvent.click(screen.getByText('submit'));

			expect(validateSpy.mock.calls.length).toBe(1);
			expect((validateSpy.mock.calls[0] as unknown[])[1]).toEqual({ input1: 'one', input2: 'two' });

			await view.rerender({ componentProperties: { checked: false }, partialUpdate: true });
			fireEvent.click(screen.getByText('submit'));

			expect(validateSpy.mock.calls.length).toBe(2);
			expect((validateSpy.mock.lastCall as unknown[] | undefined)?.[1]).toEqual({ input2: 'two' });
			expect(onSubmit).toHaveBeenCalledTimes(2);
		});

		it('excludes registration-gated controls from onFormSubmit when their field name is removed [fld-115]', async () => {
			const handleSubmit = vi.fn();
			const view = await render(
				`<form brnForm (formSubmit)="handleSubmit($event)">
					<div brnField [name]="name">
						<div brnCheckboxGroup [defaultValue]="['apple']">
							<div brnFieldItem><brn-checkbox value="apple" /></div>
							<div brnFieldItem><brn-checkbox value="banana" /></div>
						</div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit, name: 'fruits' as string | null } },
			);

			fireEvent.click(screen.getByText('submit'));
			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(lastValues(handleSubmit)).toEqual({ fruits: ['apple'] });

			await view.rerender({ componentProperties: { name: null }, partialUpdate: true });
			fireEvent.click(screen.getByText('submit'));

			expect(handleSubmit).toHaveBeenCalledTimes(2);
			expect(lastValues(handleSubmit)).toEqual({});
		});

		it('uses the Field.Control name for form submission and form validation values [fld-116]', async () => {
			const handleSubmit = vi.fn();
			const validate = vi.fn((): null => null);
			await render(
				`<form brnForm (formSubmit)="handleSubmit($event)">
					<div brnField><input brnFieldControl name="email" value="one@example.com" /></div>
					<div brnField name="confirmEmail" [validate]="validate">
						<input brnFieldControl value="one@example.com" />
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit, validate } },
			);

			fireEvent.click(screen.getByText('submit'));

			const expected = { email: 'one@example.com', confirmEmail: 'one@example.com' };
			expect((validate.mock.lastCall as unknown[] | undefined)?.[1]).toEqual(expected);
			expect(lastValues(handleSubmit)).toEqual(expected);
		});

		it('updates the Field.Control name fallback when the name changes [fld-117]', async () => {
			const handleSubmit = vi.fn();
			const view = await render(
				`<form brnForm (formSubmit)="handleSubmit($event)">
					<div brnField><input brnFieldControl [name]="name" value="one@example.com" /></div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit, name: 'email' as string | null } },
			);

			fireEvent.click(screen.getByText('submit'));
			expect(lastValues(handleSubmit)).toEqual({ email: 'one@example.com' });

			await view.rerender({ componentProperties: { name: 'alternateEmail' }, partialUpdate: true });
			fireEvent.click(screen.getByText('submit'));
			expect(lastValues(handleSubmit)).toEqual({ alternateEmail: 'one@example.com' });

			await view.rerender({ componentProperties: { name: null }, partialUpdate: true });
			fireEvent.click(screen.getByText('submit'));
			expect(lastValues(handleSubmit)).toEqual({});
		});

		it('uses the Field.Control name fallback when the Field.Root name is removed [fld-118]', async () => {
			const view = await render(
				`<form brnForm [errors]="errors">
					<div brnField [name]="rootName">
						<input brnFieldControl name="email" />
						<div brnFieldError data-testid="default-error"></div>
					</div>
				</form>`,
				{
					imports,
					componentProperties: {
						errors: { email: 'Email is already taken' },
						rootName: 'rootEmail' as string | null,
					},
				},
			);

			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
			expect(screen.getByTestId('default-error')).toHaveAttribute('hidden');

			await view.rerender({ componentProperties: { rootName: null }, partialUpdate: true });
			await view.fixture.whenStable();

			expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
			expect(screen.getByTestId('default-error')).not.toHaveAttribute('hidden');
			expect(screen.getByTestId('default-error')).toHaveTextContent('Email is already taken');
		});
	});

	describe('style hooks', () => {
		describe('touched', () => {
			it('should apply [data-touched] style hook to all components when touched [fld-158]', async () => {
				await render(`<div brnField data-testid="root">${PARTS}</div>`, { imports });
				const control = screen.getByTestId('control');
				const error = screen.getByTestId('error');

				for (const part of STYLED) expect(screen.getByTestId(part)).not.toHaveAttribute('data-touched');
				expect(error).toHaveAttribute('hidden');

				fireEvent.focus(control);
				fireEvent.blur(control);

				for (const part of STYLED) expect(screen.getByTestId(part)).toHaveAttribute('data-touched', '');
				expect(error).toHaveAttribute('hidden');
			});
		});

		describe('dirty', () => {
			it('should apply [data-dirty] style hook to all components when dirty [fld-159]', async () => {
				await render(`<div brnField data-testid="root">${PARTS}</div>`, { imports });
				const control = screen.getByTestId('control');

				for (const part of STYLED) expect(screen.getByTestId(part)).not.toHaveAttribute('data-dirty');

				change(control, 'value');
				for (const part of STYLED) expect(screen.getByTestId(part)).toHaveAttribute('data-dirty', '');

				change(control, '');
				for (const part of STYLED) expect(screen.getByTestId(part)).not.toHaveAttribute('data-dirty');
			});

			it('keeps [data-dirty] on a RadioGroup when returning to the first picked value [fld-162]', async () => {
				await render(ControlledRadioHost);
				const root = screen.getByTestId('root');
				expect(root).not.toHaveAttribute('data-dirty');

				fireEvent.click(screen.getByText('a'));
				await expect.element(root).toHaveAttribute('data-dirty', '');

				fireEvent.click(screen.getByText('b'));
				fireEvent.click(screen.getByText('a'));
				await expect.element(root).toHaveAttribute('data-dirty', '');
				expect(screen.getAllByRole('radio')[0]).toHaveAttribute('aria-checked', 'true');
			});
		});

		describe('control remount', () => {
			it('keeps the original baseline when a controlled control remounts [fld-164]', async () => {
				const { fixture } = await render(ControlledRemountHost);
				const root = screen.getByTestId('root');

				change(screen.getByTestId('control'), 'b');
				await expect.element(root).toHaveAttribute('data-dirty', '');

				fireEvent.click(screen.getByText('toggle'));
				await fixture.whenStable();
				expect(screen.queryByTestId('control')).toBeNull();
				fireEvent.click(screen.getByText('toggle'));
				await fixture.whenStable();

				expect(screen.getByTestId('control')).toHaveValue('b');
				expect(root).toHaveAttribute('data-dirty', '');

				change(screen.getByTestId('control'), 'a');
				await expect.element(root).not.toHaveAttribute('data-dirty');
			});

			it('keeps the field baseline when the control is swapped [fld-165]', async () => {
				const view = await render(
					`<div brnField data-testid="root">
						@if (swapped) {
							<input brnFieldControl data-testid="control" value="x" />
						} @else {
							<input brnFieldControl value="a" />
						}
					</div>`,
					{ imports, componentProperties: { swapped: false } },
				);
				const root = screen.getByTestId('root');

				await view.rerender({ componentProperties: { swapped: true } });
				await view.fixture.whenStable();
				const control = screen.getByTestId('control');

				change(control, 'y');
				await expect.element(root).toHaveAttribute('data-dirty', '');

				change(control, 'a');
				await expect.element(root).not.toHaveAttribute('data-dirty');
			});
		});

		describe('filled', () => {
			it('should apply [data-filled] style hook to all components when filled [fld-167]', async () => {
				await render(`<div brnField data-testid="root">${PARTS}</div>`, { imports });
				const control = screen.getByTestId('control');

				for (const part of STYLED) expect(screen.getByTestId(part)).not.toHaveAttribute('data-filled');

				change(control, 'value');
				for (const part of STYLED) expect(screen.getByTestId(part)).toHaveAttribute('data-filled', '');

				change(control, '');
				for (const part of STYLED) expect(screen.getByTestId(part)).not.toHaveAttribute('data-filled');
			});

			it('changes [data-filled] when the value is changed externally [fld-168]', async () => {
				const user = userEvent.setup();
				const { fixture } = await render(ExternalValueHost);
				await fixture.whenStable();

				expect(screen.getByRole('textbox')).not.toHaveAttribute('data-filled', '');

				await user.click(screen.getByRole('button', { name: 'change' }));
				await fixture.whenStable();
				expect(screen.getByRole('textbox')).toHaveValue('test');
				expect(screen.getByRole('textbox')).toHaveAttribute('data-filled', '');

				await user.click(screen.getByRole('button', { name: 'reset' }));
				await fixture.whenStable();
				expect(screen.getByRole('textbox')).toHaveValue('');
				expect(screen.getByRole('textbox')).not.toHaveAttribute('data-filled', '');
			});
		});

		describe('focused', () => {
			it('should apply [data-focused] style hook to all components when focused [fld-169]', async () => {
				await render(`<div brnField data-testid="root">${PARTS}</div>`, { imports });
				const control = screen.getByTestId('control');

				for (const part of STYLED) expect(screen.getByTestId(part)).not.toHaveAttribute('data-focused');

				fireEvent.focus(control);
				for (const part of STYLED) expect(screen.getByTestId(part)).toHaveAttribute('data-focused', '');

				fireEvent.blur(control);
				for (const part of STYLED) expect(screen.getByTestId(part)).not.toHaveAttribute('data-focused');
			});
		});
	});

	describe('prop: dirty', () => {
		it('controls the dirty state [fld-172]', async () => {
			await render(`<div brnField data-testid="root" dirty>${PARTS}</div>`, { imports });
			for (const part of STYLED) expect(screen.getByTestId(part)).toHaveAttribute('data-dirty');
		});

		it('uses the controlled dirty state for required validation [fld-173]', async () => {
			await render(
				`<div brnField dirty validationMode="onBlur">
					<input brnFieldControl data-testid="control" required />
					<div brnFieldError data-testid="error"></div>
				</div>`,
				{ imports },
			);
			const control = screen.getByTestId('control');

			fireEvent.focus(control);
			fireEvent.blur(control);

			expect(control).toHaveAttribute('aria-invalid', 'true');
			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		});

		it('does not update controlled dirty state from user input [fld-174]', async () => {
			await render(`<div brnField data-testid="root" [dirty]="false"><input brnFieldControl /></div>`, {
				imports,
			});

			change(screen.getByRole('textbox'), 'changed');

			expect(screen.getByRole('textbox')).toHaveValue('changed');
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-dirty');
		});
	});

	describe('prop: touched', () => {
		it('controls the touched state [fld-175]', async () => {
			await render(`<div brnField data-testid="root" touched>${PARTS}</div>`, { imports });
			for (const part of STYLED) expect(screen.getByTestId(part)).toHaveAttribute('data-touched');
		});

		it('does not update controlled touched state on blur [fld-176]', async () => {
			await render(`<div brnField data-testid="root" [touched]="false"><input brnFieldControl /></div>`, {
				imports,
			});

			fireEvent.focus(screen.getByRole('textbox'));
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			fireEvent.blur(screen.getByRole('textbox'));

			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-touched');
		});
	});
});
