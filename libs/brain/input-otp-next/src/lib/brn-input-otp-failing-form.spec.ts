import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { otpImports, otpSlots, slotValues, textboxes } from './testing/brn-input-otp-testing.test';

describe('BrnInputOtp autoSubmit when something throws during the change', () => {
	async function complete(control: FormControl<string>, changed: () => void) {
		const errors: unknown[] = [];
		const heard: string[] = [];
		TestBed.configureTestingModule({
			providers: [{ provide: ErrorHandler, useValue: { handleError: (error: unknown) => errors.push(error) } }],
			rethrowApplicationErrors: false,
		});
		const { container } = await render(
			`<form (submit)="submitted($event)">
				<brn-input-otp length="6" autoSubmit [formControl]="control" (valueChange)="changed()" (valueComplete)="completed()">
					${otpSlots(6)}
				</brn-input-otp>
			</form>`,
			{
				imports: [...otpImports, ReactiveFormsModule],
				componentProperties: {
					control,
					changed: () => {
						heard.push('change');
						changed();
					},
					completed: () => heard.push('complete'),
					submitted: (event: SubmitEvent) => {
						event.preventDefault();
						heard.push('submit');
					},
				},
			},
		);
		const first = container.querySelector<HTMLInputElement>('input[brnInputOtpInput]');
		expect(first).not.toBeNull();
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			errors.push(event.error);
		};
		window.addEventListener('error', failed, { capture: true });
		try {
			if (first !== null) fireEvent.input(first, { target: { value: '123456' } });
		} finally {
			window.removeEventListener('error', failed, { capture: true });
		}
		return { errors: [...new Set(errors)], heard };
	}

	it('does not complete or submit when the form throws', async () => {
		const control = new FormControl('', { nonNullable: true });
		control.setValidators(({ value }) => {
			if (value === '123456') throw new Error('validator failed');
			return null;
		});
		const { errors, heard } = await complete(control, () => undefined);
		expect(errors).toEqual([new Error('validator failed')]);
		expect(heard).toEqual([]);
		expect(control.value).toBe('123456');
	});

	it('still completes and submits when a valueChange handler throws, different from Base UI', async () => {
		const { errors, heard } = await complete(new FormControl('', { nonNullable: true }), () => {
			throw new Error('handler failed');
		});
		expect(errors).toEqual([new Error('handler failed')]);
		expect(heard).toEqual(['change', 'complete', 'submit']);
	});

	it('shows one character per slot when the form throws on every change', async () => {
		const errors: string[] = [];
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			errors.push(event.message);
		};
		const control = new FormControl('', { nonNullable: true });
		control.setValidators(({ value }) => {
			if (value !== '') throw new Error('validator failed');
			return null;
		});
		const { fixture } = await render(
			`<brn-input-otp length="6" [formControl]="control">${otpSlots(6)}</brn-input-otp>`,
			{
				imports: [...otpImports, ReactiveFormsModule],
				componentProperties: { control },
			},
		);
		window.addEventListener('error', failed, { capture: true });
		try {
			await userEvent.click(textboxes()[0]);
			await userEvent.keyboard('1');
			await fixture.whenStable();
			await userEvent.keyboard('2');
			await fixture.whenStable();
		} finally {
			window.removeEventListener('error', failed, { capture: true });
		}
		expect(errors.length).toBeGreaterThan(0);
		expect(control.value).toBe('12');
		expect(slotValues()).toEqual(['1', '2', '', '', '', '']);
	});
});
