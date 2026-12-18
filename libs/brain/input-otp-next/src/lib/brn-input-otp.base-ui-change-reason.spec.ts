import { fireEvent } from '@testing-library/angular';
import { hiddenInput, renderOtp, slotValues, textboxes } from './testing/brn-input-otp-testing.test';

const reported = 'name="otp" (valueChangeDetails)="change($event)" (valueInvalidDetails)="invalid($event)"';
const completed = `${reported} (valueCompleteDetails)="complete($event)"`;

function outputs() {
	return { change: vi.fn(), invalid: vi.fn(), complete: vi.fn() };
}

describe('BrnInputOtp, Base UI OTPFieldRoot: the reason of a change', () => {
	it('fires `input-clear` when clearing a slot by input [otp-74]', async () => {
		const { change } = outputs();
		await renderOtp('defaultValue="1" (valueChangeDetails)="change($event)"', { change });
		fireEvent.input(textboxes()[0], { target: { value: '' } });
		expect(change).toHaveBeenCalledTimes(1);
		expect(change.mock.calls[0]?.[0].value).toBe('');
		expect(change.mock.calls[0]?.[0].reason).toBe('input-clear');
	});

	it('removes a character and moves focus to the previous slot with backspace [otp-111]', async () => {
		const { change } = outputs();
		await renderOtp('defaultValue="1234" (valueChangeDetails)="change($event)"', { change });
		const inputs = textboxes();
		inputs[1].focus();
		fireEvent.keyDown(inputs[1], { key: 'Backspace' });
		expect(slotValues().join('')).toBe('134');
		expect(document.activeElement).toBe(inputs[0]);
		expect(change).toHaveBeenCalledTimes(1);
		expect(change.mock.calls[0]?.[0].value).toBe('134');
		expect(change.mock.calls[0]?.[0].reason).toBe('keyboard');
	});

	it('handles password manager autofill through the hidden input [otp-121]', async () => {
		const { change, invalid, complete } = outputs();
		await renderOtp(completed, { change, invalid, complete });
		const hidden = hiddenInput();
		expect(hidden).not.toBeNull();
		if (hidden === null) return;
		fireEvent.input(hidden, { target: { value: '12a34b56' } });
		const inputs = textboxes();
		expect(slotValues()).toEqual(['1', '2', '3', '4', '5', '6']);
		expect(document.activeElement).toBe(inputs[5]);
		expect(change).toHaveBeenCalledTimes(1);
		expect(change.mock.calls[0]?.[0].value).toBe('123456');
		expect(change.mock.calls[0]?.[0].reason).toBe('input-change');
		expect(invalid).toHaveBeenCalledTimes(1);
		expect(invalid.mock.calls[0]?.[0].value).toBe('12a34b56');
		expect(invalid.mock.calls[0]?.[0].reason).toBe('input-change');
		expect(complete).toHaveBeenCalledTimes(1);
		expect(complete.mock.calls[0]?.[0]).toEqual({ value: '123456', reason: 'input-change' });
	});

	it('composes validation and custom normalization during hidden input autofill [otp-122]', async () => {
		const { change, invalid, complete } = outputs();
		await renderOtp(`${completed} validationType="alphanumeric" [normalizeValue]="normalize"`, {
			change,
			invalid,
			complete,
			normalize: (value: string) => value.toUpperCase(),
		});
		const hidden = hiddenInput();
		expect(hidden).not.toBeNull();
		if (hidden === null) return;
		fireEvent.input(hidden, { target: { value: 'ab-12 cd!' } });
		const inputs = textboxes();
		expect(slotValues()).toEqual(['A', 'B', '1', '2', 'C', 'D']);
		expect(document.activeElement).toBe(inputs[5]);
		expect(change).toHaveBeenCalledTimes(1);
		expect(change.mock.calls[0]?.[0].value).toBe('AB12CD');
		expect(change.mock.calls[0]?.[0].reason).toBe('input-change');
		expect(invalid).toHaveBeenCalledTimes(1);
		expect(invalid.mock.calls[0]?.[0].value).toBe('ab-12 cd!');
		expect(invalid.mock.calls[0]?.[0].reason).toBe('input-change');
		expect(complete).toHaveBeenCalledTimes(1);
		expect(complete.mock.calls[0]?.[0]).toEqual({ value: 'AB12CD', reason: 'input-change' });
	});
});
