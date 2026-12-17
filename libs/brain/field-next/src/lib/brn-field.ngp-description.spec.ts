import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type AbstractControl, FormControl, ReactiveFormsModule, type ValidationErrors } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

const imports = [...BrnFieldImports, ReactiveFormsModule];

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			<div brnFieldDescription data-testid="description">Test Description</div>
			<input [formControl]="control" brnFieldControl />
		</div>
	`,
})
class RequiredHost {
	public readonly control = new FormControl('', {
		validators: [(control) => (control.value ? null : { required: true })],
	});
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnFieldDescription data-testid="description">Test Description</div>
			<input [formControl]="control" brnFieldControl />
		</div>
	`,
})
class DisabledHost {
	public readonly control = new FormControl({ value: '', disabled: true });
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" #field="brnField">
			<div brnFieldDescription data-testid="description">Test Description</div>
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

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			<div brnFieldDescription data-testid="description">Test Description</div>
			<input [formControl]="control" brnFieldControl />
		</div>
	`,
})
class MinLengthHost {
	public readonly control = new FormControl('', {
		nonNullable: true,
		validators: [(control: AbstractControl<string>) => (control.value.length < 3 ? { minlength: true } : null)],
	});
}

const REMOVABLE = `<div brnField>
	@if (showDescription) {
		<div id="test-desc" brnFieldDescription>Test Description</div>
	}
	<input brnFieldControl />
</div>`;

function type(input: HTMLInputElement, value: string): void {
	input.value = value;
	input.dispatchEvent(new Event('input'));
}

describe('BrnFieldDescription, ng-primitives NgpDescription', () => {
	it('should initialize with correct attributes [ngfld-1]', async () => {
		await render(`<div brnFieldDescription data-testid="description">Test Description</div>`, { imports });
		const description = screen.getByTestId('description');
		expect(description).toBeInTheDocument();
		expect(description).toHaveAttribute('id');
		expect(description.getAttribute('id')).toMatch(/^brn-field-description\S*-\d+$/);
	});

	it('should use provided ID when specified [ngfld-2]', async () => {
		await render(`<div brnFieldDescription id="custom-description" data-testid="description">Test Description</div>`, {
			imports,
		});
		expect(screen.getByTestId('description')).toHaveAttribute('id', 'custom-description');
	});

	it('should register with form field when description is present [ngfld-3]', async () => {
		await render(
			`<div brnField>
				<div id="test-desc" brnFieldDescription>Test Description</div>
				<input brnFieldControl />
			</div>`,
			{ imports },
		);
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'test-desc');
	});

	it('should unregister from form field when description is removed [ngfld-4]', async () => {
		const view = await render(REMOVABLE, { imports, componentProperties: { showDescription: true } });
		const input = screen.getByRole('textbox');
		expect(input).toHaveAttribute('aria-describedby', 'test-desc');
		await view.rerender({ componentProperties: { showDescription: false } });
		await view.fixture.whenStable();
		expect(input).not.toHaveAttribute('aria-describedby');
	});

	it('should reflect form field status in data attributes [ngfld-5]', async () => {
		const { fixture } = await render(RequiredHost);
		const description = screen.getByTestId('description');
		expect(description).not.toHaveAttribute('data-invalid');
		expect(description).not.toHaveAttribute('data-valid');
		expect(description).not.toHaveAttribute('data-touched');

		fixture.componentInstance.control.markAsTouched();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(description).toHaveAttribute('data-touched', '');
		expect(description).toHaveAttribute('data-invalid', '');
		expect(description).not.toHaveAttribute('data-valid');

		type(screen.getByRole<HTMLInputElement>('textbox'), 'test');
		fixture.detectChanges();
		await fixture.whenStable();
		expect(description).toHaveAttribute('data-valid', '');
		expect(description).toHaveAttribute('data-dirty', '');
		expect(description).not.toHaveAttribute('data-invalid');
	});

	it('should show disabled status when form control is disabled [ngfld-6]', async () => {
		await render(DisabledHost);
		expect(screen.getByTestId('description')).toHaveAttribute('data-disabled', '');
	});

	it('should show pending status during async validation [ngfld-7]', async () => {
		const { fixture } = await render(AsyncHost);
		const description = screen.getByTestId('description');
		const host = fixture.componentInstance;

		host.control.setValue('test');
		host.control.markAsTouched();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(host.control.pending).toBe(true);
		expect(screen.getByTestId('kind')).toHaveTextContent('pending');
		expect(description).toHaveAttribute('data-touched', '');
		expect(description).not.toHaveAttribute('data-pending');
		expect(description).not.toHaveAttribute('data-valid');
		expect(description).not.toHaveAttribute('data-invalid');

		host.release()(null);
		await Promise.resolve();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(screen.getByTestId('kind')).toHaveTextContent('valid');
		expect(description).toHaveAttribute('data-valid', '');
	});

	it('should work without a form field parent [ngfld-8]', async () => {
		await render(`<div brnFieldDescription data-testid="description">Standalone Description</div>`, { imports });
		const description = screen.getByTestId('description');
		expect(description).toBeInTheDocument();
		expect(description).toHaveAttribute('id');
		expect(description).not.toHaveAttribute('data-invalid');
		expect(description).not.toHaveAttribute('data-valid');
		expect(description).not.toHaveAttribute('data-touched');
	});

	it('should handle multiple descriptions in same form field [ngfld-9]', async () => {
		await render(
			`<div brnField>
				<div id="desc-1" brnFieldDescription>First Description</div>
				<div id="desc-2" brnFieldDescription>Second Description</div>
				<input brnFieldControl />
			</div>`,
			{ imports },
		);
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'desc-1 desc-2');
	});

	it('should clean up properly when description is removed [ngfld-10]', async () => {
		const view = await render(REMOVABLE, { imports, componentProperties: { showDescription: true } });
		const input = screen.getByRole('textbox');
		expect(input).toHaveAttribute('aria-describedby', 'test-desc');
		await view.rerender({ componentProperties: { showDescription: false } });
		await view.fixture.whenStable();
		expect(document.getElementById('test-desc')).toBeNull();
		expect(input).not.toHaveAttribute('aria-describedby');
		await view.rerender({ componentProperties: { showDescription: true } });
		await view.fixture.whenStable();
		expect(input).toHaveAttribute('aria-describedby', 'test-desc');
	});

	it('should handle all form field state combinations [ngfld-11]', async () => {
		const { fixture } = await render(MinLengthHost);
		const description = screen.getByTestId('description');
		const input = screen.getByRole<HTMLInputElement>('textbox');
		expect(description).not.toHaveAttribute('data-dirty');
		expect(description).not.toHaveAttribute('data-touched');
		expect(description).not.toHaveAttribute('data-invalid');
		expect(description).not.toHaveAttribute('data-valid');

		type(input, 'ab');
		fixture.componentInstance.control.markAsTouched();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(description).toHaveAttribute('data-dirty', '');
		expect(description).toHaveAttribute('data-touched', '');
		expect(description).toHaveAttribute('data-invalid', '');
		expect(description).not.toHaveAttribute('data-valid');

		type(input, 'valid');
		fixture.detectChanges();
		await fixture.whenStable();
		expect(description).toHaveAttribute('data-dirty', '');
		expect(description).toHaveAttribute('data-touched', '');
		expect(description).toHaveAttribute('data-valid', '');
		expect(description).not.toHaveAttribute('data-invalid');
	});
});
