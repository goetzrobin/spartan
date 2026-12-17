import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, type ValidationErrors, Validators } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';
import { BrnFieldControl } from './brn-field-control';

const imports = [...BrnFieldImports, FormsModule, ReactiveFormsModule];

const REACTIVE = `<input brnFieldControl data-testid="control" [formControl]="formControl" />`;

const NATIVE_ELEMENTS = ['select', 'textarea', 'input'] as const;

function markup(element: string, attributes: string): string {
	return element === 'input'
		? `<input brnFieldControl data-testid="control" ${attributes} />`
		: `<${element} brnFieldControl data-testid="control" ${attributes}></${element}>`;
}

@Component({
	selector: 'brn-test-custom',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '<ng-content />',
})
class CustomElement {}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			<input [disabled]="disabled()" [formControl]="control" brnFieldControl />
		</div>
	`,
})
class StatusHost {
	public readonly disabled = signal(false);
	public readonly control = new FormControl('');
	public readonly fieldControl = viewChild.required(BrnFieldControl);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" #field="brnField">
			<input [formControl]="control" brnFieldControl />
			<output data-testid="kind">{{ field.validity().kind }}</output>
		</div>
	`,
})
class AsyncHost {
	public readonly release = signal<(errors: ValidationErrors | null) => void>(() => undefined);
	public readonly control = new FormControl('', {
		asyncValidators: [
			(): Promise<ValidationErrors | null> =>
				new Promise((resolve) => {
					this.release.set(resolve);
				}),
		],
	});
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

describe('BrnFieldControl, ng-primitives NgpFormControl', () => {
	it('should initialise correctly [ngfld-25]', async () => {
		await render(`<input brnFieldControl data-testid="control" />`, { imports });
		expect(screen.getByTestId('control')).toBeInTheDocument();
		expect(screen.getByTestId('control')).toHaveAttribute('id');
	});

	describe('disabled attribute', () => {
		it('should not apply disabled attribute on div even if disabled is true [ngfld-26]', async () => {
			await render(
				`<div brnField [disabled]="true">
					<div brnFieldBinding #binding="brnFieldBinding" data-testid="control">{{ binding.disabled() }}</div>
				</div>`,
				{ imports },
			);
			expect(screen.getByTestId('control')).toHaveTextContent('true');
			expect(screen.getByTestId('control')).not.toHaveAttribute('disabled');
		});

		it('should not apply disabled attribute on custom element even if disabled is true [ngfld-27]', async () => {
			await render(
				`<div brnField [disabled]="true">
					<brn-test-custom brnFieldBinding #binding="brnFieldBinding" data-testid="control">{{ binding.disabled() }}</brn-test-custom>
				</div>`,
				{ imports: [...imports, CustomElement] },
			);
			expect(screen.getByTestId('control')).toHaveTextContent('true');
			expect(screen.getByTestId('control')).not.toHaveAttribute('disabled');
		});

		it.each(NATIVE_ELEMENTS)(
			'should apply disabled attribute on <%s> when disabled is true [ngfld-28]',
			async (element) => {
				await render(markup(element, '[disabled]="true"'), { imports });
				expect(screen.getByTestId('control')).toHaveAttribute('disabled');
				expect(screen.getByTestId('control')).toBeDisabled();
			},
		);

		it.each(NATIVE_ELEMENTS)(
			'should not apply disabled attribute on <%s> when disabled is false [ngfld-29]',
			async (element) => {
				await render(markup(element, '[disabled]="false"'), { imports });
				expect(screen.getByTestId('control')).not.toHaveAttribute('disabled');
			},
		);

		it.each(NATIVE_ELEMENTS)('should not apply disabled attribute on <%s> by default [ngfld-30]', async (element) => {
			await render(markup(element, ''), { imports });
			expect(screen.getByTestId('control')).not.toHaveAttribute('disabled');
		});
	});

	describe('data attributes with NgModel', () => {
		it('should set data-pristine initially [ngfld-31]', async () => {
			const user = userEvent.setup();
			const { fixture } = await render(`<input brnFieldControl data-testid="control" [(ngModel)]="value" />`, {
				imports,
				componentProperties: { value: '' },
			});
			await fixture.whenStable();
			const control = screen.getByTestId('control');
			expect(control).not.toHaveAttribute('data-dirty');
			expect(control).not.toHaveAttribute('data-touched');

			await user.type(control, 'a');
			await settle(fixture);
			expect(control).toHaveAttribute('data-dirty', '');
		});

		it('should set data-disabled when disabled [ngfld-32]', async () => {
			const { fixture } = await render(
				`<input brnFieldControl data-testid="control" [(ngModel)]="value" [disabled]="true" />`,
				{ imports, componentProperties: { value: '' } },
			);
			await fixture.whenStable();
			expect(screen.getByTestId('control')).toHaveAttribute('data-disabled', '');
		});
	});

	describe('data attributes with Reactive Forms', () => {
		it('should set data-pristine initially [ngfld-33]', async () => {
			const user = userEvent.setup();
			const { fixture } = await render(REACTIVE, {
				imports,
				componentProperties: { formControl: new FormControl('') },
			});
			const control = screen.getByTestId('control');
			expect(control).not.toHaveAttribute('data-dirty');
			expect(control).not.toHaveAttribute('data-touched');

			await user.type(control, 'a');
			await settle(fixture);
			expect(control).toHaveAttribute('data-dirty', '');
		});

		it('should set data-valid when form control is valid [ngfld-34]', async () => {
			const formControl = new FormControl('valid value');
			const { fixture } = await render(REACTIVE, { imports, componentProperties: { formControl } });
			const control = screen.getByTestId('control');
			expect(control).not.toHaveAttribute('data-valid');
			expect(control).not.toHaveAttribute('data-invalid');

			formControl.markAsTouched();
			await settle(fixture);
			expect(control).toHaveAttribute('data-valid', '');
			expect(control).not.toHaveAttribute('data-invalid');
		});

		it('should set data-invalid when form control has validation errors [ngfld-35]', async () => {
			const formControl = new FormControl('', [Validators.required]);
			formControl.markAsTouched();
			await render(REACTIVE, { imports, componentProperties: { formControl } });
			const control = screen.getByTestId('control');
			expect(control).toHaveAttribute('data-invalid', '');
			expect(control).not.toHaveAttribute('data-valid');
		});

		it('should set data-disabled when form control is disabled [ngfld-36]', async () => {
			await render(REACTIVE, {
				imports,
				componentProperties: { formControl: new FormControl({ value: '', disabled: true }) },
			});
			expect(screen.getByTestId('control')).toHaveAttribute('data-disabled', '');
			expect(screen.getByTestId('control')).toBeDisabled();
		});
	});

	describe('form field integration', () => {
		it('should connect with form field labels and descriptions [ngfld-37]', async () => {
			await render(
				`<div brnField>
					<label id="test-label" brnFieldLabel>Name</label>
					<input id="test-input" brnFieldControl />
					<div id="test-desc" brnFieldDescription>Enter your name</div>
				</div>`,
				{ imports },
			);
			const input = screen.getByRole('textbox');
			expect(input).toHaveAttribute('id', 'test-input');
			expect(input).toHaveAttribute('aria-labelledby', 'test-label');
			expect(input).toHaveAttribute('aria-describedby', 'test-desc');
		});

		it('should register and unregister with form field [ngfld-38]', async () => {
			const view = await render(
				`<div brnField>
					<label brnFieldLabel data-testid="label">Name</label>
					@if (showInput) {
						<input id="test-control" brnFieldControl />
					}
				</div>`,
				{ imports, componentProperties: { showInput: true } },
			);
			await view.fixture.whenStable();
			expect(document.getElementById('test-control')).not.toBeNull();
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'test-control');

			await view.rerender({ componentProperties: { showInput: false } });
			await view.fixture.whenStable();
			expect(document.getElementById('test-control')).toBeNull();
			expect(screen.getByTestId('label')).not.toHaveAttribute('for');
		});

		it('should handle multiple labels and descriptions [ngfld-39]', async () => {
			await render(
				`<div brnField>
					<label id="label-1" brnFieldLabel>First Label</label>
					<label id="label-2" brnFieldLabel>Second Label</label>
					<input brnFieldControl />
					<div id="desc-1" brnFieldDescription>First description</div>
					<div id="desc-2" brnFieldDescription>Second description</div>
				</div>`,
				{ imports },
			);
			const input = screen.getByRole('textbox');
			expect(input).toHaveAttribute('aria-labelledby', 'label-2');
			expect(input).toHaveAttribute('aria-describedby', 'desc-1 desc-2');
			expect(document.getElementById('label-1')).toHaveAttribute('for', input.id);
			expect(document.getElementById('label-2')).toHaveAttribute('for', input.id);
		});

		it('should work without a form field parent [ngfld-40]', async () => {
			await render(`<input brnFieldControl />`, { imports });
			const input = screen.getByRole('textbox');
			expect(input).toBeInTheDocument();
			expect(input).toHaveAttribute('id');
			expect(input).not.toHaveAttribute('aria-labelledby');
			expect(input).not.toHaveAttribute('aria-describedby');
		});
	});

	describe('status signal', () => {
		it('should return correct status signal [ngfld-41]', async () => {
			const { fixture } = await render(StatusHost);
			const host = fixture.componentInstance;
			const facts = host.fieldControl().facts;
			expect(facts().valid).toBeNull();
			expect(facts().disabled).toBe(false);
			expect(facts().dirty).toBe(false);
			expect(facts().touched).toBe(false);

			host.control.markAsTouched();
			host.control.markAsDirty();
			await settle(fixture);
			expect(facts().touched).toBe(true);
			expect(facts().dirty).toBe(true);
			expect(facts().valid).toBe(true);

			host.disabled.set(true);
			await settle(fixture);
			expect(facts().disabled).toBe(true);
		});

		it('should reflect status through data attributes [ngfld-42]', async () => {
			const { fixture } = await render(StatusHost);
			const host = fixture.componentInstance;
			const input = screen.getByRole('textbox');
			expect(input).not.toHaveAttribute('data-valid');
			expect(input).not.toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('data-disabled');
			expect(input).not.toHaveAttribute('data-touched');
			expect(input).not.toHaveAttribute('data-dirty');

			host.control.markAsTouched();
			host.control.markAsDirty();
			await settle(fixture);
			expect(input).toHaveAttribute('data-touched', '');
			expect(input).toHaveAttribute('data-dirty', '');
			expect(input).toHaveAttribute('data-valid', '');

			host.disabled.set(true);
			await settle(fixture);
			expect(input).toHaveAttribute('data-disabled', '');
		});
	});

	describe('async validation', () => {
		it('should handle async validation status [ngfld-43]', async () => {
			const { fixture } = await render(AsyncHost);
			const host = fixture.componentInstance;
			const input = screen.getByRole('textbox');

			host.control.setValue('test');
			host.control.markAsTouched();
			await settle(fixture);
			expect(host.control.pending).toBe(true);
			expect(screen.getByTestId('kind')).toHaveTextContent('pending');
			expect(input).toHaveAttribute('data-touched', '');
			expect(input).not.toHaveAttribute('data-pending');
			expect(input).not.toHaveAttribute('data-valid');
			expect(input).not.toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('aria-invalid');

			host.release()(null);
			await Promise.resolve();
			await settle(fixture);
			expect(input).toHaveAttribute('data-valid', '');
		});
	});

	describe('combined disabled state', () => {
		it('should handle disabled status from both parent and form control [ngfld-44]', async () => {
			const { fixture } = await render(StatusHost);
			const host = fixture.componentInstance;
			const input = screen.getByRole('textbox');
			expect(input).not.toHaveAttribute('data-disabled');
			expect(input).not.toHaveAttribute('disabled');

			host.disabled.set(true);
			await settle(fixture);
			expect(input).toHaveAttribute('data-disabled', '');
			expect(input).toHaveAttribute('disabled');

			host.disabled.set(false);
			host.control.disable();
			await settle(fixture);
			expect(input).toHaveAttribute('data-disabled', '');
			expect(input).toHaveAttribute('disabled');
		});
	});

	describe('id handling', () => {
		it('should generate unique ID when not provided [ngfld-45]', async () => {
			await render(`<input brnFieldControl /><input brnFieldControl />`, { imports });
			const [first, second] = screen.getAllByRole('textbox');
			expect(first).toHaveAttribute('id');
			expect(first?.getAttribute('id')).toMatch(/^brn-field-control\S*-\d+$/);
			expect(second?.getAttribute('id')).toMatch(/^brn-field-control\S*-\d+$/);
			expect(first?.id).not.toBe(second?.id);
		});

		it('should use provided ID when specified [ngfld-46]', async () => {
			await render(`<input brnFieldControl id="custom-id" />`, { imports });
			expect(screen.getByRole('textbox')).toHaveAttribute('id', 'custom-id');
		});
	});

	describe('aria-invalid', () => {
		it('should not expose aria-invalid without a tracked control [ngfld-47]', async () => {
			const user = userEvent.setup();
			await render(`<input brnFieldControl data-testid="control" />`, { imports });
			const control = screen.getByTestId('control');
			expect(control).not.toHaveAttribute('aria-invalid');
			await user.click(control);
			await user.tab();
			expect(control).not.toHaveAttribute('aria-invalid');
		});

		it('should not expose aria-invalid when the control is valid [ngfld-48]', async () => {
			const formControl = new FormControl('valid value');
			const { fixture } = await render(REACTIVE, { imports, componentProperties: { formControl } });
			const control = screen.getByTestId('control');
			expect(control).not.toHaveAttribute('aria-invalid');
			formControl.markAsTouched();
			await settle(fixture);
			expect(control).toHaveAttribute('data-touched', '');
			expect(control).not.toHaveAttribute('aria-invalid');
		});

		it('should not expose aria-invalid while the control is invalid but untouched [ngfld-49]', async () => {
			const formControl = new FormControl('', [Validators.required]);
			await render(REACTIVE, { imports, componentProperties: { formControl } });
			expect(formControl.invalid).toBe(true);
			expect(screen.getByTestId('control')).not.toHaveAttribute('aria-invalid');
		});

		it('should expose aria-invalid="true" once an invalid control is touched [ngfld-50]', async () => {
			const formControl = new FormControl('', [Validators.required]);
			const { fixture } = await render(REACTIVE, { imports, componentProperties: { formControl } });
			const control = screen.getByTestId('control');
			expect(control).not.toHaveAttribute('aria-invalid');

			formControl.markAsTouched();
			await settle(fixture);
			expect(control).toHaveAttribute('aria-invalid', 'true');
		});

		it('should expose aria-invalid="true" after an invalid control is blurred [ngfld-51]', async () => {
			const user = userEvent.setup();
			const formControl = new FormControl('', [Validators.required]);
			const { fixture } = await render(REACTIVE, { imports, componentProperties: { formControl } });
			const control = screen.getByTestId('control');
			expect(control).not.toHaveAttribute('aria-invalid');

			await user.click(control);
			expect(control).not.toHaveAttribute('aria-invalid');
			await user.tab();
			await settle(fixture);
			expect(control).toHaveAttribute('aria-invalid', 'true');
		});

		it('should keep data-invalid ungated while aria-invalid waits for interaction [ngfld-52]', async () => {
			const formControl = new FormControl('', [Validators.required]);
			const { fixture } = await render(REACTIVE, { imports, componentProperties: { formControl } });
			const control = screen.getByTestId('control');
			expect(control).not.toHaveAttribute('data-invalid');
			expect(control).not.toHaveAttribute('aria-invalid');

			formControl.markAsTouched();
			await settle(fixture);
			expect(control).toHaveAttribute('data-invalid', '');
			expect(control).toHaveAttribute('aria-invalid', 'true');
		});

		it('should toggle aria-invalid as validity changes once touched [ngfld-53]', async () => {
			const formControl = new FormControl('', [Validators.required]);
			const { fixture } = await render(REACTIVE, { imports, componentProperties: { formControl } });
			const control = screen.getByTestId('control');

			formControl.markAsTouched();
			await settle(fixture);
			expect(control).toHaveAttribute('aria-invalid', 'true');

			formControl.setValue('now valid');
			await settle(fixture);
			expect(control).not.toHaveAttribute('aria-invalid');

			formControl.setValue('');
			await settle(fixture);
			expect(control).toHaveAttribute('aria-invalid', 'true');
		});
	});
});
