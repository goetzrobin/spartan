import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField, minLength, required } from '@angular/forms/signals';
import { fireEvent, render } from '@testing-library/angular';
import { BrnInputOtpImports } from '../index';
import { ngpHidden, ngpSlot, ngpSlots, renderNgp } from './testing/brn-input-otp-ngp.test';
import { otpImports } from './testing/brn-input-otp-testing.test';

let initialValue = '';

@Component({
	selector: 'brn-test-signal-otp',
	imports: [BrnInputOtpImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-input-otp length="4" [formField]="f.code">
			@for (slot of [0, 1, 2, 3]; track slot) {
				<input brnInputOtpInput [attr.data-testid]="'slot-' + slot" />
			}
		</brn-input-otp>
	`,
})
class SignalOtp {
	public readonly isDisabled = signal(false);
	public readonly model = signal({ code: initialValue });
	public readonly f = form(this.model, (path) => {
		disabled(path.code, () => this.isDisabled());
		required(path.code);
		minLength(path.code, 4);
	});
}

function renderSignal(code = '') {
	initialValue = code;
	return render(SignalOtp);
}

function renderForm(attrs: string, componentProperties: Record<string, unknown>, extra: unknown[] = []) {
	return render(`<brn-input-otp length="4" ${attrs}>${ngpSlots(4)}</brn-input-otp>`, {
		imports: [...otpImports, ...(extra as never[])],
		componentProperties,
	});
}

describe('BrnInputOtp, ng-primitives InputOtp component', () => {
	it('renders the configured number of slots [ngotp-1]', async () => {
		const view = await renderNgp(4);
		expect(view.getByTestId('slot-0')).toBeInTheDocument();
		expect(view.getByTestId('slot-3')).toBeInTheDocument();
		expect(view.queryByTestId('slot-4')).toBeNull();
	});

	it('derives maxlength from the length input [ngotp-3]', async () => {
		await renderNgp(4);
		expect(ngpHidden()).toHaveAttribute('maxlength', '4');
	});

	it('defaults inputmode to numeric [ngotp-4]', async () => {
		await renderNgp(4);
		expect(ngpHidden()).toHaveAttribute('inputmode', 'numeric');
	});

	it('spreads a typed value across the slots [ngotp-5]', async () => {
		await renderNgp(4);
		fireEvent.input(ngpHidden(), { target: { value: '12' } });
		expect(ngpSlot(0)).toHaveValue('1');
		expect(ngpSlot(1)).toHaveValue('2');
		expect(ngpSlot(0)).toHaveAttribute('data-filled');
	});

	it('reflects the disabled input onto the hidden input [ngotp-6]', async () => {
		await renderNgp(4, `[disabled]="true"`);
		expect(ngpHidden()).toHaveAttribute('disabled');
	});

	it('does not accept typing while disabled [ngotp-7]', async () => {
		await renderNgp(4, `[disabled]="true"`);
		fireEvent.input(ngpHidden(), { target: { value: '12' } });
		expect(ngpSlot(0)).toHaveValue('');
		expect(ngpSlot(0)).not.toHaveAttribute('data-filled');
	});

	it('shows a placeholder in empty slots [ngotp-8]', async () => {
		await renderNgp(4, `placeholder="•"`);
		expect(ngpSlot(0)).toHaveAttribute('placeholder', '•');
		expect(ngpSlot(0)).toHaveAttribute('data-placeholder');
	});
});

describe('BrnInputOtp, ng-primitives InputOtp template-driven forms', () => {
	it('reflects the initial [(ngModel)] value across the slots [ngotp-9]', async () => {
		const view = await renderForm('[(ngModel)]="value"', { value: '12' }, [FormsModule]);
		await view.fixture.whenStable();
		expect(ngpSlot(0)).toHaveValue('1');
		expect(ngpSlot(1)).toHaveValue('2');
		expect(ngpSlot(2)).toHaveValue('');
	});

	it('binds with [(ngModel)] two-way on typing [ngotp-10]', async () => {
		const ngModelChange = vi.fn();
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			const view = await renderForm(
				'[(ngModel)]="value" (ngModelChange)="ngModelChange($event)"',
				{ value: '', ngModelChange },
				[FormsModule],
			);
			await view.fixture.whenStable();
			fireEvent.input(ngpHidden(), { target: { value: '12' } });
			await view.fixture.whenStable();
			expect(ngpSlot(0)).toHaveValue('1');
			expect(ngModelChange).toHaveBeenCalledTimes(1);
			expect(ngModelChange).toHaveBeenLastCalledWith('12');
			await view.rerender({ componentProperties: { value: '34', ngModelChange } });
			await view.fixture.whenStable();
			expect(ngpSlot(0)).toHaveValue('3');
			expect(ngpSlot(1)).toHaveValue('4');
			expect(ngModelChange).toHaveBeenCalledTimes(1);
			expect(error).not.toHaveBeenCalled();
		} finally {
			error.mockRestore();
		}
	});
});

describe('BrnInputOtp, ng-primitives InputOtp reactive forms', () => {
	it('reflects the initial form control value [ngotp-11]', async () => {
		const formControl = new FormControl('12');
		await renderForm('[formControl]="formControl"', { formControl }, [ReactiveFormsModule]);
		expect(ngpSlot(0)).toHaveValue('1');
		expect(ngpSlot(1)).toHaveValue('2');
		expect(formControl.value).toBe('12');
	});

	it('updates the form control on typing and the DOM on setValue [ngotp-12]', async () => {
		const formControl = new FormControl<string | null>('');
		const view = await renderForm('[formControl]="formControl"', { formControl }, [ReactiveFormsModule]);
		fireEvent.input(ngpHidden(), { target: { value: '12' } });
		expect(formControl.value).toBe('12');
		formControl.setValue('34');
		view.fixture.detectChanges();
		await view.fixture.whenStable();
		expect(ngpSlot(0)).toHaveValue('3');
		expect(ngpSlot(1)).toHaveValue('4');
	});

	it('reflects the disabled state from the form control [ngotp-13]', async () => {
		const formControl = new FormControl('');
		const view = await renderForm('[formControl]="formControl"', { formControl }, [ReactiveFormsModule]);
		await view.fixture.whenStable();
		expect(ngpHidden()).not.toHaveAttribute('disabled');
		formControl.disable();
		view.fixture.detectChanges();
		await view.fixture.whenStable();
		expect(ngpHidden()).toHaveAttribute('disabled');
	});

	it('does not accept typing while the form control is disabled [ngotp-14]', async () => {
		const formControl = new FormControl({ value: '', disabled: true });
		const view = await renderForm('[formControl]="formControl"', { formControl }, [ReactiveFormsModule]);
		await view.fixture.whenStable();
		fireEvent.input(ngpHidden(), { target: { value: '12' } });
		expect(formControl.value).toBe('');
		expect(ngpSlot(0)).toHaveValue('');
		formControl.enable();
		view.fixture.detectChanges();
		await view.fixture.whenStable();
		fireEvent.input(ngpHidden(), { target: { value: '12' } });
		expect(formControl.value).toBe('12');
		expect(ngpSlot(0)).toHaveValue('1');
	});

	it('clears the slots when the control is reset [ngotp-16]', async () => {
		const formControl = new FormControl('12');
		const view = await renderForm('[formControl]="formControl"', { formControl }, [ReactiveFormsModule]);
		expect(ngpSlot(0)).toHaveValue('1');
		formControl.reset();
		view.fixture.detectChanges();
		await view.fixture.whenStable();
		expect(formControl.value).toBeNull();
		expect(ngpSlot(0)).toHaveValue('');
		expect(ngpSlot(0)).not.toHaveAttribute('data-filled');
	});

	it('does not loop writeValue back through onChange (regression) [ngotp-17]', async () => {
		const formControl = new FormControl<string | null>('');
		const view = await render(`<brn-input-otp length="6" [formControl]="formControl">${ngpSlots(6)}</brn-input-otp>`, {
			imports: [...otpImports, ReactiveFormsModule],
			componentProperties: { formControl },
		});
		const spy = vi.fn();
		formControl.valueChanges.subscribe(spy);
		formControl.setValue('123456');
		view.fixture.detectChanges();
		await view.fixture.whenStable();
		expect(spy).toHaveBeenCalledTimes(1);
		expect(spy).toHaveBeenCalledWith('123456');
	});
});

describe('BrnInputOtp, ng-primitives InputOtp signal forms', () => {
	it('reflects the initial field value [ngotp-69]', async () => {
		const view = await renderSignal('12');
		expect(ngpSlot(0)).toHaveValue('1');
		expect(ngpSlot(1)).toHaveValue('2');
		expect(view.fixture.componentInstance.f.code().value()).toBe('12');
	});

	it('updates the model on typing and the DOM on a model change [ngotp-70]', async () => {
		const view = await renderSignal();
		fireEvent.input(ngpHidden(), { target: { value: '12' } });
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.model().code).toBe('12');
		view.fixture.componentInstance.model.set({ code: '34' });
		await view.fixture.whenStable();
		expect(ngpSlot(0)).toHaveValue('3');
		expect(ngpSlot(1)).toHaveValue('4');
	});

	it('reflects the disabled state from the field [ngotp-71]', async () => {
		const view = await renderSignal();
		await view.fixture.whenStable();
		expect(ngpHidden()).not.toHaveAttribute('disabled');
		view.fixture.componentInstance.isDisabled.set(true);
		await view.fixture.whenStable();
		expect(ngpHidden()).toHaveAttribute('disabled');
	});

	it('does not accept typing while the field is disabled [ngotp-72]', async () => {
		const view = await renderSignal();
		view.fixture.componentInstance.isDisabled.set(true);
		await view.fixture.whenStable();
		fireEvent.input(ngpHidden(), { target: { value: '12' } });
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.model().code).toBe('');
		expect(ngpSlot(0)).toHaveValue('');
		view.fixture.componentInstance.isDisabled.set(false);
		await view.fixture.whenStable();
		fireEvent.input(ngpHidden(), { target: { value: '12' } });
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.model().code).toBe('12');
		expect(ngpSlot(0)).toHaveValue('1');
	});

	it('clears the slots when the model is cleared [ngotp-74]', async () => {
		const view = await renderSignal('12');
		expect(ngpSlot(0)).toHaveValue('1');
		view.fixture.componentInstance.model.set({ code: '' });
		await view.fixture.whenStable();
		expect(ngpSlot(0)).toHaveValue('');
		expect(ngpSlot(0)).not.toHaveAttribute('data-filled');
	});

	it('reports validation errors from the field [ngotp-75]', async () => {
		const view = await renderSignal();
		const field = view.fixture.componentInstance.f.code;
		expect(field().invalid()).toBe(true);
		expect(field().errors()[0]?.kind).toBe('required');
		fireEvent.input(ngpHidden(), { target: { value: '12' } });
		await view.fixture.whenStable();
		expect(field().errors()[0]?.kind).toBe('minLength');
		fireEvent.input(ngpHidden(), { target: { value: '1234' } });
		await view.fixture.whenStable();
		expect(field().valid()).toBe(true);
	});
});
