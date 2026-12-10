import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, type ValidationErrors, Validators } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

const imports = [...BrnFieldImports, ReactiveFormsModule];

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			@if (showError()) {
				<div [id]="errorId()" brnFieldError data-testid="error">Test Error</div>
			}
			<input [formControl]="control" brnFieldControl />
		</div>
	`,
})
class AnyErrorHost {
	public readonly showError = signal(true);
	public readonly errorId = signal('test-error');
	public readonly control = new FormControl('', [Validators.required, Validators.minLength(3)]);
}

const TWO_ERRORS = `<div brnField validationMode="onBlur">
	<div id="required-error" brnFieldError match="required">Required Error</div>
	<div id="minlength-error" brnFieldError match="minlength">Minlength Error</div>
	<input [formControl]="control" brnFieldControl />
</div>`;

function twoErrors(): FormControl<string | null> {
	return new FormControl('', [Validators.required, Validators.minLength(3)]);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			<div brnFieldError data-testid="error">Test Error</div>
			<input [formControl]="control" brnFieldControl />
		</div>
	`,
})
class DisabledHost {
	public readonly control = new FormControl({ value: '', disabled: true }, [Validators.required]);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			<div id="req-error" brnFieldError match="required">Required</div>
			<div id="min-error" brnFieldError match="minlength">Min Length</div>
			<div id="email-error" brnFieldError match="email">Email</div>
			<input [formControl]="control" brnFieldControl />
		</div>
	`,
})
class ThreeErrorsHost {
	public readonly control = new FormControl('', [Validators.required, Validators.minLength(5), Validators.email]);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			<div id="async-error" brnFieldError match="asyncError">Async Error</div>
			<input [formControl]="control" brnFieldControl />
		</div>
	`,
})
class AsyncHost {
	public readonly runs = signal<readonly Promise<ValidationErrors | null>[]>([]);
	public readonly control = new FormControl('', {
		asyncValidators: [
			(control): Promise<ValidationErrors | null> => {
				const run = Promise.resolve(control.value === 'invalid' ? { asyncError: true } : null);
				this.runs.update((runs) => [...runs, run]);
				return run;
			},
		],
	});
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

async function hides(fixture: ComponentFixture<unknown>, error: HTMLElement): Promise<void> {
	await vi.waitFor(() => {
		fixture.detectChanges();
		expect(error).toHaveAttribute('hidden');
	});
}

async function touch(fixture: ComponentFixture<unknown>, control: FormControl): Promise<void> {
	control.markAsTouched();
	await settle(fixture);
}

async function setValue(fixture: ComponentFixture<unknown>, control: FormControl, value: string): Promise<void> {
	control.setValue(value);
	await settle(fixture);
}

describe('BrnFieldError, ng-primitives NgpError', () => {
	it('should initialize with correct attributes [ngfld-12]', async () => {
		await render(`<div brnFieldError data-testid="error">Test Error</div>`, { imports });
		const error = screen.getByTestId('error');
		expect(error).toBeInTheDocument();
		expect(error).toHaveAttribute('id');
		expect(error.getAttribute('id')).toMatch(/^brn-field-error\S*-\d+$/);
	});

	it('should use provided ID when specified [ngfld-13]', async () => {
		await render(`<div brnFieldError id="custom-error" data-testid="error">Test Error</div>`, { imports });
		expect(screen.getByTestId('error')).toHaveAttribute('id', 'custom-error');
	});

	it('should register and unregister with form field when error is present [ngfld-14]', async () => {
		const { fixture } = await render(AnyErrorHost);
		const control = fixture.componentInstance.control;
		const input = screen.getByRole('textbox');
		expect(input).not.toHaveAttribute('aria-describedby');

		await touch(fixture, control);
		expect(input).toHaveAttribute('aria-describedby', 'test-error');

		await setValue(fixture, control, 'valid');
		expect(input).not.toHaveAttribute('aria-describedby');

		await setValue(fixture, control, '');
		expect(input).toHaveAttribute('aria-describedby', 'test-error');
	});

	it('should only register when specific validator fails [ngfld-15]', async () => {
		const control = twoErrors();
		const { fixture } = await render(TWO_ERRORS, { imports, componentProperties: { control } });
		const input = screen.getByRole('textbox');
		expect(input).not.toHaveAttribute('aria-describedby');

		await touch(fixture, control);
		expect(input).toHaveAttribute('aria-describedby', 'required-error');

		await setValue(fixture, control, 'ab');
		expect(input).toHaveAttribute('aria-describedby', 'minlength-error');

		await setValue(fixture, control, 'valid');
		expect(input).not.toHaveAttribute('aria-describedby');
	});

	it('should show all errors when no specific validator is specified [ngfld-16]', async () => {
		const { fixture } = await render(AnyErrorHost);
		const control = fixture.componentInstance.control;
		const input = screen.getByRole('textbox');
		const error = screen.getByTestId('error');
		expect(error).toHaveAttribute('hidden');

		await touch(fixture, control);
		expect(input).toHaveAttribute('aria-describedby', 'test-error');
		expect(error).not.toHaveAttribute('hidden');

		await setValue(fixture, control, 'ab');
		expect(input).toHaveAttribute('aria-describedby', 'test-error');
		expect(error).not.toHaveAttribute('hidden');

		await setValue(fixture, control, 'valid');
		expect(input).not.toHaveAttribute('aria-describedby');
		await hides(fixture, error);
	});

	it('should reflect form field status in data attributes [ngfld-17]', async () => {
		const { fixture } = await render(AnyErrorHost);
		const control = fixture.componentInstance.control;
		const error = screen.getByTestId('error');
		expect(error).not.toHaveAttribute('data-invalid');
		expect(error).not.toHaveAttribute('data-valid');

		await touch(fixture, control);
		expect(error).toHaveAttribute('data-invalid', '');
		expect(error).toHaveAttribute('data-touched', '');
		expect(error).not.toHaveAttribute('data-valid');

		await setValue(fixture, control, 'test');
		expect(error).toHaveAttribute('data-valid', '');
		expect(error).not.toHaveAttribute('data-invalid');
	});

	it('should show validator state in data-validator attribute [ngfld-18]', async () => {
		const control = twoErrors();
		const { fixture } = await render(TWO_ERRORS, { imports, componentProperties: { control } });
		const error = screen.getByText('', { selector: '#required-error' });
		expect(error).toHaveAttribute('hidden');
		expect(error).toHaveTextContent('');

		await touch(fixture, control);
		expect(error).not.toHaveAttribute('hidden');
		expect(error).toHaveTextContent('Required Error');

		await setValue(fixture, control, 'test');
		await hides(fixture, error);
		expect(error).toHaveTextContent('');
	});

	it('should handle ID changes properly [ngfld-19]', async () => {
		const { fixture } = await render(AnyErrorHost);
		const control = fixture.componentInstance.control;
		const input = screen.getByRole('textbox');
		await touch(fixture, control);
		expect(input).toHaveAttribute('aria-describedby', 'test-error');

		fixture.componentInstance.errorId.set('new-id');
		await settle(fixture);
		expect(screen.getByTestId('error')).toHaveAttribute('id', 'new-id');
		expect(input).toHaveAttribute('aria-describedby', 'new-id');
	});

	it('should handle disabled status [ngfld-20]', async () => {
		await render(DisabledHost);
		const error = screen.getByTestId('error');
		expect(error).toHaveAttribute('data-disabled', '');
		expect(error).toHaveAttribute('hidden');
	});

	it('should work without a form field parent [ngfld-21]', async () => {
		await render(`<div brnFieldError data-testid="error">Standalone Error</div>`, { imports });
		const error = screen.getByTestId('error');
		expect(error).toBeInTheDocument();
		expect(error).toHaveAttribute('id');
		expect(error).toHaveAttribute('hidden');
		expect(error).not.toHaveAttribute('data-invalid');
	});

	it('should handle multiple errors for different validators [ngfld-22]', async () => {
		const { fixture } = await render(ThreeErrorsHost);
		const control = fixture.componentInstance.control;
		const input = screen.getByRole('textbox');
		expect(input).not.toHaveAttribute('aria-describedby');

		await touch(fixture, control);
		expect(input).toHaveAttribute('aria-describedby', 'req-error');

		await setValue(fixture, control, 'abc');
		expect(input).toHaveAttribute('aria-describedby', 'min-error email-error');

		await setValue(fixture, control, 'invalid-email');
		expect(input).toHaveAttribute('aria-describedby', 'email-error');

		await setValue(fixture, control, 'test@example.com');
		expect(input).not.toHaveAttribute('aria-describedby');
	});

	it('should clean up properly on destroy [ngfld-23]', async () => {
		const { fixture } = await render(AnyErrorHost);
		const control = fixture.componentInstance.control;
		const input = screen.getByRole('textbox');
		await touch(fixture, control);
		expect(input).toHaveAttribute('aria-describedby', 'test-error');

		fixture.componentInstance.showError.set(false);
		await settle(fixture);
		expect(screen.queryByTestId('error')).toBeNull();
		expect(input).not.toHaveAttribute('aria-describedby');
		expect(input).toHaveAttribute('aria-invalid', 'true');
	});

	it('should handle async validation errors [ngfld-24]', async () => {
		const { fixture } = await render(AsyncHost);
		const input = screen.getByRole('textbox');
		const asyncError = screen.getByText('', { selector: '#async-error' });
		const host = fixture.componentInstance;
		const validated = async (): Promise<void> => {
			await Promise.all(host.runs());
			await settle(fixture);
		};

		host.control.setValue('invalid');
		host.control.markAsTouched();
		await validated();
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(asyncError).not.toHaveAttribute('hidden');
		});
		expect(asyncError).toHaveTextContent('Async Error');
		expect(input).toHaveAttribute('aria-describedby', 'async-error');

		host.control.setValue('valid');
		await validated();
		await hides(fixture, asyncError);
		expect(input).not.toHaveAttribute('aria-describedby');
	});
});
