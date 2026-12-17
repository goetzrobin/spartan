import { ChangeDetectionStrategy, Component, forwardRef } from '@angular/core';
import {
	type ControlValueAccessor,
	FormControl,
	FormGroup,
	NG_VALUE_ACCESSOR,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

@Component({
	selector: 'brn-test-address',
	imports: [BrnFieldImports, ReactiveFormsModule],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AddressInput), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [formGroup]="inner">
			<div brnField validationMode="onBlur" data-testid="street">
				<input brnFieldControl formControlName="street" />
			</div>
		</div>
	`,
})
class AddressInput implements ControlValueAccessor {
	public readonly inner = new FormGroup({ street: new FormControl('', { validators: Validators.required }) });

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
	imports: [ReactiveFormsModule, AddressInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="outer">
			<brn-test-address formControlName="address" />
		</form>
	`,
})
class AddressHost {
	public readonly outer = new FormGroup({ address: new FormControl('') });
}

describe('a field control with its own form control inside a value accessor bound to another one', () => {
	it('follows its own, nearest form control', async () => {
		const view = await render(AddressHost);
		const address = view.fixture.debugElement.query((node) => node.providerTokens.includes(AddressInput))
			.componentInstance as AddressInput;
		const street = screen.getByTestId('street');
		expect(street).not.toHaveAttribute('data-invalid');

		address.inner.controls.street.markAsTouched();
		await view.fixture.whenStable();
		expect(street).toHaveAttribute('data-invalid');
	});
});

@Component({
	selector: 'brn-test-bare-address',
	imports: [BrnFieldImports, ReactiveFormsModule],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BareAddressInput), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [formGroup]="inner">
			<input brnFieldControl formControlName="street" />
		</div>
	`,
})
class BareAddressInput implements ControlValueAccessor {
	public readonly inner = new FormGroup({ street: new FormControl('', { validators: Validators.required }) });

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
	imports: [ReactiveFormsModule, BareAddressInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="outer">
			<brn-test-bare-address formControlName="address" />
		</form>
	`,
})
class BareAddressHost {
	public readonly outer = new FormGroup({ address: new FormControl('') });
}

describe('a field control with its own form control and no field, inside a value accessor bound to another one', () => {
	it('follows its own, nearest form control', async () => {
		const view = await render(BareAddressHost);
		const address = view.fixture.debugElement.query((node) => node.providerTokens.includes(BareAddressInput))
			.componentInstance as BareAddressInput;
		const street = screen.getByRole('textbox');
		expect(street).not.toHaveAttribute('aria-invalid');

		address.inner.controls.street.markAsTouched();
		await view.fixture.whenStable();
		expect(street).toHaveAttribute('aria-invalid', 'true');
	});
});
