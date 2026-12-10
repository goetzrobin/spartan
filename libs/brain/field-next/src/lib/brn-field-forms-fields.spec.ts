import { ChangeDetectionStrategy, Component, forwardRef } from '@angular/core';
import {
	type ControlValueAccessor,
	FormControl,
	NG_VALUE_ACCESSOR,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

@Component({
	selector: 'brn-test-email',
	imports: [BrnFieldImports],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => EmailInput), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="inner">
			<input brnFieldControl />
		</div>
	`,
})
class EmailInput implements ControlValueAccessor {
	public writeValue(): void {
		return undefined;
	}

	public registerOnChange(): void {
		return undefined;
	}

	public registerOnTouched(): void {
		return undefined;
	}
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule, EmailInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-email brnFieldBinding [formControl]="email" />
	`,
})
class AloneHost {
	public readonly email = new FormControl('', { validators: Validators.required });
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule, EmailInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="outer">
			<brn-test-email brnFieldBinding [formControl]="email" />
		</div>
	`,
})
class FieldHost {
	public readonly email = new FormControl('', { validators: Validators.required });
}

describe('a value accessor with its own field, bound to a form control', () => {
	it('shows the errors of the form control in its own field', async () => {
		const view = await render(AloneHost);
		const inner = screen.getByTestId('inner');
		expect(inner).not.toHaveAttribute('data-invalid');

		view.fixture.componentInstance.email.markAsTouched();
		await view.fixture.whenStable();
		expect(inner).toHaveAttribute('data-invalid');
	});

	it('shows them in its own field and in the field around it', async () => {
		const view = await render(FieldHost);
		const inner = screen.getByTestId('inner');
		const outer = screen.getByTestId('outer');

		view.fixture.componentInstance.email.markAsTouched();
		await view.fixture.whenStable();
		expect(inner).toHaveAttribute('data-invalid');
		expect(outer).toHaveAttribute('data-invalid');

		view.fixture.componentInstance.email.setValue('a@b.c');
		await view.fixture.whenStable();
		expect(inner).not.toHaveAttribute('data-invalid');
		expect(outer).not.toHaveAttribute('data-invalid');
	});
});
