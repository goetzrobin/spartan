import { ChangeDetectionStrategy, Component, forwardRef, signal } from '@angular/core';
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
	selector: 'brn-test-wrapped-search',
	imports: [BrnFieldImports],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => WrappedSearch), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnFieldControl />
	`,
})
class WrappedSearch implements ControlValueAccessor {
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

function short(): FormControl<string | null> {
	return new FormControl('a', { validators: Validators.minLength(3) });
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			@if (shown()) {
				<input brnFieldBinding [formControl]="control" />
			}
		</div>
	`,
})
class BareHost {
	public readonly shown = signal(true);
	public readonly control = short();
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule, WrappedSearch],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			@if (shown()) {
				<brn-test-wrapped-search brnFieldBinding [formControl]="control" />
			}
		</div>
	`,
})
class NestedHost {
	public readonly shown = signal(true);
	public readonly control = short();
}

describe.each([
	['a bare forms binding', BareHost],
	['a forms binding around a value accessor that wraps a field control', NestedHost],
] as const)('%s removed from its field', (_name, host) => {
	it('leaves the field and lets a binding shown again follow its control', async () => {
		const view = await render<BareHost | NestedHost>(host);
		const component = view.fixture.componentInstance;
		const field = screen.getByTestId('field');
		component.control.markAsTouched();
		await view.fixture.whenStable();
		expect(field).toHaveAttribute('data-invalid');
		expect(field).toHaveAttribute('data-touched');

		component.shown.set(false);
		await view.fixture.whenStable();
		expect(field).not.toHaveAttribute('data-invalid');
		expect(field).not.toHaveAttribute('data-touched');
		expect(field).not.toHaveAttribute('data-filled');

		component.shown.set(true);
		await view.fixture.whenStable();
		expect(field).toHaveAttribute('data-invalid');
		component.control.setValue('abcd');
		await view.fixture.whenStable();
		expect(field).not.toHaveAttribute('data-invalid');
	});
});
