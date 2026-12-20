import { fireEvent, render } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BRN_INPUT_OTP_ANDROID } from './brn-input-otp-dom';
import { otpImports, renderOtp, slotValues, textboxes } from './testing/brn-input-otp-testing.test';

describe('BrnInputOtpInput, Base UI OTPFieldInput: entry', () => {
	it('renders one textbox per slot [otp-3]', async () => {
		await renderOtp();
		expect(textboxes()).toHaveLength(6);
	});

	it('redirects focus to the first empty slot when a later empty slot is focused [otp-6]', async () => {
		await renderOtp('defaultValue="12"');
		const inputs = textboxes();
		inputs[4].focus();
		expect(document.activeElement).toBe(inputs[2]);
	});

	it('moves focus to the next slot after typing [otp-7]', async () => {
		await renderOtp();
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.input(inputs[0], { target: { value: '1' } });
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('selects the last slot after typing into it for the first time [otp-8]', async () => {
		await renderOtp('defaultValue="12345"');
		const lastInput = textboxes()[5];
		lastInput.focus();
		fireEvent.input(lastInput, { target: { value: '6' } });
		expect(document.activeElement).toBe(lastInput);
		expect(lastInput.selectionStart).toBe(0);
		expect(lastInput.selectionEnd).toBe(1);
	});

	it('keeps focus in place when typing is canceled [otp-9]', async () => {
		await renderOtp('(valueChangeDetails)="$event.cancel()"');
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.input(inputs[0], { target: { value: '1' } });
		expect(slotValues()).toEqual(['', '', '', '', '', '']);
		expect(document.activeElement).toBe(inputs[0]);
	});

	it('keeps the filled slot selected when typing an invalid character [otp-10]', async () => {
		await renderOtp('defaultValue="1"');
		const [firstInput] = textboxes();
		firstInput.focus();
		fireEvent.input(firstInput, { target: { value: 'a' } });
		expect(firstInput).toHaveValue('1');
		expect(document.activeElement).toBe(firstInput);
		expect(firstInput.selectionStart).toBe(0);
		expect(firstInput.selectionEnd).toBe(1);
	});

	it('commits an IME composition once on compositionend instead of per intermediate change [otp-11]', async () => {
		const change = vi.fn();
		await renderOtp('validationType="alphanumeric" (valueChange)="change($event)"', { change });
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.compositionStart(inputs[0]);
		fireEvent.input(inputs[0], { target: { value: 'd' } });
		fireEvent.input(inputs[0], { target: { value: 'dd' } });
		fireEvent.input(inputs[0], { target: { value: 'ddd' } });
		expect(change).not.toHaveBeenCalled();
		expect(slotValues()).toEqual(['ddd', '', '', '', '', '']);
		fireEvent.compositionEnd(inputs[0], { target: { value: 'ddd' } });
		expect(change).toHaveBeenCalledTimes(1);
		expect(change).toHaveBeenLastCalledWith('ddd');
		expect(slotValues()).toEqual(['d', 'd', 'd', '', '', '']);
		expect(document.activeElement).toBe(inputs[3]);
	});

	it('reports characters rejected from a committed IME composition [otp-12]', async () => {
		const change = vi.fn();
		const invalid = vi.fn();
		await renderOtp('(valueChange)="change($event)" (valueInvalidDetails)="invalid($event)"', { change, invalid });
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.compositionStart(inputs[0]);
		fireEvent.input(inputs[0], { target: { value: '1a' } });
		expect(invalid).not.toHaveBeenCalled();
		fireEvent.compositionEnd(inputs[0], { target: { value: '1a' } });
		expect(invalid).toHaveBeenCalledTimes(1);
		expect(invalid.mock.calls[0]?.[0].value).toBe('1a');
		expect(invalid.mock.calls[0]?.[0].reason).toBe('input-change');
		expect(change).toHaveBeenCalledTimes(1);
		expect(change).toHaveBeenLastCalledWith('1');
		expect(slotValues()).toEqual(['1', '', '', '', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('ignores keyboard commands while a composition is buffered [otp-13]', async () => {
		const change = vi.fn();
		await renderOtp('validationType="alphanumeric" defaultValue="12" (valueChange)="change($event)"', { change });
		const third = textboxes()[2];
		third.focus();
		fireEvent.compositionStart(third);
		fireEvent.input(third, { target: { value: 'a' } });
		fireEvent.keyDown(third, { key: 'Backspace' });
		expect(change).not.toHaveBeenCalled();
		expect(document.activeElement).toBe(third);
		expect(slotValues()).toEqual(['1', '2', 'a', '', '', '']);
		fireEvent.compositionEnd(third, { target: { value: '' } });
		expect(change).not.toHaveBeenCalled();
		expect(slotValues()).toEqual(['1', '2', '', '', '', '']);
	});

	it.each(['disabled', 'readonly'])(
		'does not commit a composition that ends after the field becomes %s [otp-14]',
		async (prop) => {
			const change = vi.fn();
			const view = await renderOtp(`validationType="alphanumeric" [${prop}]="locked" (valueChange)="change($event)"`, {
				change,
				locked: false,
			});
			const first = textboxes()[0];
			first.focus();
			fireEvent.compositionStart(first);
			fireEvent.input(first, { target: { value: 'abc' } });
			await view.rerender({ componentProperties: { change, locked: true } });
			fireEvent.compositionEnd(first, { target: { value: 'abc' } });
			expect(change).not.toHaveBeenCalled();
			expect(slotValues()).toEqual(['', '', '', '', '', '']);
		},
	);

	it('commits each change during an IME composition on Android [otp-1]', async () => {
		const change = vi.fn();
		await render(
			`<brn-input-otp length="3" validationType="alphanumeric" (valueChange)="change($event)">
				<input brnInputOtpInput /><input brnInputOtpInput /><input brnInputOtpInput />
			</brn-input-otp>`,
			{
				imports: otpImports,
				componentProperties: { change },
				providers: [{ provide: BRN_INPUT_OTP_ANDROID, useValue: true }],
			},
		);
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.compositionStart(inputs[0]);
		fireEvent.input(inputs[0], { target: { value: 'a' } });
		expect(change).toHaveBeenCalledTimes(1);
		expect(change).toHaveBeenLastCalledWith('a');
		expect(document.activeElement).toBe(inputs[1]);
		fireEvent.compositionEnd(inputs[0]);
		expect(change).toHaveBeenCalledTimes(1);
		expect(slotValues()).toEqual(['a', '', '']);
	});

	it('selects the slot value on mousedown [otp-15]', async () => {
		await renderOtp('defaultValue="1"');
		const [first] = textboxes();
		fireEvent.mouseDown(first);
		expect(first.selectionStart).toBe(0);
		expect(first.selectionEnd).toBe(1);
	});

	it('allows a consumer mousedown handler to prevent focus [otp-16]', async () => {
		await render(
			`<brn-input-otp length="2">
				<input brnInputOtpInput (mousedown)="$event.preventDefault()" /><input brnInputOtpInput />
			</brn-input-otp>`,
			{ imports: otpImports },
		);
		const [first] = textboxes();
		expect(fireEvent.mouseDown(first)).toBe(false);
		expect(first).not.toHaveFocus();
	});

	it('moves focus to the next slot when typing the same character into a filled slot [otp-19]', async () => {
		await renderOtp('defaultValue="12"');
		const inputs = textboxes();
		inputs[1].focus();
		await userEvent.keyboard('2');
		expect(document.activeElement).toBe(inputs[2]);
	});

	it('does not reselect the final slot when typing the same character [otp-24]', async () => {
		await renderOtp('defaultValue="123456"');
		const last = textboxes()[5];
		last.focus();
		const select = vi.spyOn(last, 'select');
		try {
			await userEvent.keyboard('6');
			expect(select).not.toHaveBeenCalled();
			expect(last).toHaveFocus();
		} finally {
			select.mockRestore();
		}
	});
});
