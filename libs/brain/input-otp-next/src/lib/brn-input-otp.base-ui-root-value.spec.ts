import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnSeparatorImports } from '@spartan-ng/brain/separator-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnInputOtpImports } from '../index';
import {
	hiddenInput,
	joinedValue,
	otpImports,
	otpSlots,
	pasteText,
	renderOtp,
	slotValues,
	textboxes,
} from './testing/brn-input-otp-testing.test';

@Component({
	selector: 'brn-test-stale-otp',
	imports: [BrnInputOtpImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-input-otp
			length="6"
			[value]="value()"
			(valueChange)="changed($event)"
			(valueCompleteDetails)="complete($event)"
		>
			@for (slot of slots; track slot) {
				<input brnInputOtpInput />
			}
		</brn-input-otp>
		<button type="button" (click)="value.set(applied)">Apply value</button>
	`,
})
class ControlledOtp {
	public readonly slots = [0, 1, 2, 3, 4, 5];
	public readonly value = signal('');
	public applied = '654321';
	public delay = -1;
	public complete: (details: unknown) => void = () => undefined;

	protected changed(next: string): void {
		if (this.delay >= 0) setTimeout(() => this.value.set(next), this.delay);
	}
}

describe('BrnInputOtp, Base UI OTPFieldRoot: value handling', () => {
	it('splits the default value across inputs [otp-56]', async () => {
		await renderOtp('defaultValue="12a34b56"');
		expect(slotValues()).toEqual(['1', '2', '3', '4', '5', '6']);
	});

	it('clamps an overlong default value to the rendered slot count [otp-57]', async () => {
		await renderOtp('defaultValue="12a34b56c7" name="otp"');
		const inputs = textboxes();
		expect(slotValues()).toEqual(['1', '2', '3', '4', '5', '6']);
		expect(inputs[0]).toHaveAttribute('maxlength', '6');
		for (const input of inputs.slice(1)) expect(input).not.toHaveAttribute('maxlength');
		expect(document.querySelector('input[name="otp"]')).toHaveValue('123456');
	});

	it('assigns slot indexes from render order when omitted [otp-58]', async () => {
		await render(`<brn-input-otp defaultValue="123" length="3">${otpSlots(3)}</brn-input-otp>`, {
			imports: otpImports,
		});
		expect(slotValues()).toEqual(['1', '2', '3']);
	});

	it('supports grouped layouts without affecting slot counting [otp-59]', async () => {
		await render(
			`<brn-input-otp defaultValue="123456" length="6">
				<div data-testid="first-group">${otpSlots(3)}</div>
				<div brnSeparator>-</div>
				<div data-testid="second-group">${otpSlots(3)}</div>
			</brn-input-otp>`,
			{ imports: [...otpImports, ...BrnSeparatorImports] },
		);
		const root = screen.getByRole('group');
		expect(root).toContainElement(screen.getByTestId('first-group'));
		expect(root).toContainElement(screen.getByTestId('second-group'));
		expect(screen.getByText('-')).toBeVisible();
		expect(slotValues()).toEqual(['1', '2', '3', '4', '5', '6']);
	});

	it('updates the rendered value in controlled mode [otp-60]', async () => {
		const view = await renderOtp('[value]="value"', { value: '123456' });
		expect(joinedValue()).toBe('123456');
		await view.rerender({ componentProperties: { value: '654321' } });
		expect(joinedValue()).toBe('654321');
	});

	it('supports alphabetic values when set to `alpha` [otp-61]', async () => {
		await renderOtp('defaultValue="1a2b3Cd4" validationType="alpha"');
		expect(slotValues()).toEqual(['a', 'b', 'C', 'd', '', '']);
	});

	it('supports typing alphabetic values when set to `alpha` [otp-62]', async () => {
		await renderOtp('validationType="alpha"');
		fireEvent.input(textboxes()[0], { target: { value: '1a2b3C' } });
		expect(joinedValue()).toBe('abC');
	});

	it('supports alphanumeric values when set to `alphanumeric` [otp-63]', async () => {
		await renderOtp('validationType="alphanumeric"');
		fireEvent.input(textboxes()[0], { target: { value: 'A1-B2c3' } });
		expect(joinedValue()).toBe('A1B2c3');
	});

	it('applies single-character validation to each visible slot [otp-64]', async () => {
		await renderOtp('validationType="alphanumeric"');
		expect(textboxes()[0]).toHaveAttribute('pattern', '[a-zA-Z0-9]{1}');
	});

	it('omits the hidden validation pattern when set to `none` [otp-66]', async () => {
		await renderOtp('name="otp" validationType="none"');
		const hidden = document.querySelector('input[name="otp"]');
		expect(hidden).not.toBeNull();
		expect(hidden).not.toHaveAttribute('pattern');
	});

	it('allows a custom inputMode when validation is set to `none` [otp-67]', async () => {
		await renderOtp('name="otp" validationType="none" inputMode="numeric"');
		expect(textboxes()[0]).toHaveAttribute('inputmode', 'numeric');
		expect(document.querySelector('input[name="otp"]')).toHaveAttribute('inputmode', 'numeric');
	});

	it('allows overriding the built-in inputMode when needed [otp-68]', async () => {
		await renderOtp('name="otp" validationType="numeric" inputMode="text"');
		expect(textboxes()[0]).toHaveAttribute('inputmode', 'text');
		expect(document.querySelector('input[name="otp"]')).toHaveAttribute('inputmode', 'text');
	});

	it('supports custom normalization when `validationType` is `none` [otp-69]', async () => {
		const normalize = (value: string) => value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
		await renderOtp('validationType="none" [normalizeValue]="normalize"', { normalize });
		fireEvent.input(textboxes()[0], { target: { value: 'ab-12 cd' } });
		expect(joinedValue()).toBe('AB12CD');
	});

	it('composes with built-in validation and advances focus [otp-70]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			await renderOtp('validationType="alphanumeric" [normalizeValue]="normalize"', {
				normalize: (value: string) => value.toUpperCase(),
			});
			const inputs = textboxes();
			fireEvent.input(inputs[0], { target: { value: 'a!' } });
			expect(joinedValue()).toBe('A');
			expect(inputs[1]).toHaveFocus();
			expect(warn).not.toHaveBeenCalled();
		} finally {
			warn.mockRestore();
		}
	});

	it('composes built-in validation and custom normalization for pasted values [otp-71]', async () => {
		await renderOtp('validationType="alphanumeric" [normalizeValue]="normalize"', {
			normalize: (value: string) => value.toUpperCase(),
		});
		pasteText(textboxes()[0], 'ab-12 cd!');
		expect(joinedValue()).toBe('AB12CD');
	});

	it('composes built-in validation and custom normalization from a non-first slot [otp-72]', async () => {
		await renderOtp('defaultValue="12" validationType="alphanumeric" [normalizeValue]="normalize"', {
			normalize: (value: string) => value.toUpperCase(),
		});
		const inputs = textboxes();
		inputs[2].focus();
		fireEvent.input(inputs[2], { target: { value: 'a!' } });
		expect(joinedValue()).toBe('12A');
		expect(inputs[3]).toHaveFocus();
	});

	it.each([
		['typing is normalized before the OTP value updates', '', null, '1a', '1', 'input-change'],
		[
			'custom normalization removes characters',
			'validationType="none" inputMode="numeric"',
			/[^0-3]/g,
			'1209',
			'120',
			'input-change',
		],
	] as const)('fires the invalid output when %s [otp-75, otp-76]', async (_, attrs, keep, raw, value, reason) => {
		const invalid = vi.fn();
		const normalize = keep === null ? undefined : (text: string) => text.replace(keep, '');
		await renderOtp(`${attrs} [normalizeValue]="normalize" (valueInvalidDetails)="invalid($event)"`, {
			invalid,
			normalize,
		});
		fireEvent.input(textboxes()[0], { target: { value: raw } });
		expect(joinedValue()).toBe(value);
		expect(invalid).toHaveBeenCalledTimes(1);
		expect(invalid.mock.calls[0]?.[0].value).toBe(raw);
		expect(invalid.mock.calls[0]?.[0].reason).toBe(reason);
	});

	it.each([
		[
			'custom normalization removes characters after built-in validation',
			(v: string) => v.replace(/[^0-3]/g, ''),
			'1209',
			'120',
		],
		[
			'built-in validation removes characters before custom normalization expands the value',
			(v: string) => (v === '1' ? '12' : v),
			'1a',
			'12',
		],
		['custom normalization removes all characters after built-in validation', () => '', '1', ''],
	] as const)('fires the invalid output when %s [otp-77, otp-78, otp-79]', async (_, normalize, raw, value) => {
		const invalid = vi.fn();
		await renderOtp('validationType="numeric" [normalizeValue]="normalize" (valueInvalidDetails)="invalid($event)"', {
			invalid,
			normalize,
		});
		fireEvent.input(textboxes()[0], { target: { value: raw } });
		expect(joinedValue()).toBe(value);
		expect(invalid).toHaveBeenCalledTimes(1);
		expect(invalid.mock.calls[0]?.[0].value).toBe(raw);
		expect(invalid.mock.calls[0]?.[0].reason).toBe('input-change');
	});

	it('fires `input-paste` when pasted text is normalized before the OTP value updates [otp-80]', async () => {
		const invalid = vi.fn();
		await renderOtp('(valueInvalidDetails)="invalid($event)"', { invalid });
		pasteText(textboxes()[0], '12a34');
		expect(joinedValue()).toBe('1234');
		expect(invalid).toHaveBeenCalledTimes(1);
		expect(invalid.mock.calls[0]?.[0].value).toBe('12a34');
		expect(invalid.mock.calls[0]?.[0].reason).toBe('input-paste');
	});

	it('fires `input-paste` when custom normalization removes characters after built-in validation [otp-81]', async () => {
		const invalid = vi.fn();
		await renderOtp('validationType="numeric" [normalizeValue]="normalize" (valueInvalidDetails)="invalid($event)"', {
			invalid,
			normalize: (value: string) => value.replace(/[^0-3]/g, ''),
		});
		pasteText(textboxes()[0], '1209');
		expect(joinedValue()).toBe('120');
		expect(invalid).toHaveBeenCalledTimes(1);
		expect(invalid.mock.calls[0]?.[0].value).toBe('1209');
		expect(invalid.mock.calls[0]?.[0].reason).toBe('input-paste');
	});

	it('renders the hidden input with the value as it is normalized [otp-57]', async () => {
		await renderOtp('defaultValue="1a2"');
		expect(hiddenInput()).toHaveValue('12');
	});
});

describe('BrnInputOtp, Base UI OTPFieldRoot: value complete', () => {
	it('fires when typing completes the OTP [otp-82]', async () => {
		const complete = vi.fn();
		await renderOtp('(valueCompleteDetails)="complete($event)"', { complete });
		fireEvent.input(textboxes()[0], { target: { value: '123456' } });
		expect(complete).toHaveBeenCalledTimes(1);
		expect(complete.mock.calls[0]?.[0]).toEqual({ value: '123456', reason: 'input-change' });
	});

	it('fires `input-paste` when pasting completes the OTP [otp-83]', async () => {
		const complete = vi.fn();
		await renderOtp('(valueCompleteDetails)="complete($event)"', { complete });
		pasteText(textboxes()[0], '123456');
		expect(complete).toHaveBeenCalledTimes(1);
		expect(complete.mock.calls[0]?.[0]).toEqual({ value: '123456', reason: 'input-paste' });
	});

	it('fires `input-paste` when a complete paste replaces a complete OTP [otp-84]', async () => {
		const complete = vi.fn();
		await renderOtp('(valueCompleteDetails)="complete($event)"', { complete });
		const [first] = textboxes();
		pasteText(first, '123456');
		pasteText(first, '654321');
		pasteText(first, '654321');
		expect(complete.mock.calls.map((call) => call[0])).toEqual([
			{ value: '123456', reason: 'input-paste' },
			{ value: '654321', reason: 'input-paste' },
			{ value: '654321', reason: 'input-paste' },
		]);
	});

	it('fires `input-paste` when pasting into a middle slot completes the OTP [otp-85]', async () => {
		const complete = vi.fn();
		await renderOtp('defaultValue="12" (valueCompleteDetails)="complete($event)"', { complete });
		const inputs = textboxes();
		inputs[2].focus();
		pasteText(inputs[2], '3456');
		expect(complete).toHaveBeenCalledTimes(1);
		expect(complete.mock.calls[0]?.[0]).toEqual({ value: '123456', reason: 'input-paste' });
	});

	it('does not fire when a completion-making paste is canceled [otp-86]', async () => {
		const complete = vi.fn();
		await renderOtp('(valueChangeDetails)="$event.cancel()" (valueCompleteDetails)="complete($event)"', { complete });
		pasteText(textboxes()[0], '123456');
		expect(complete).not.toHaveBeenCalled();
	});

	it('does not fire before the OTP becomes complete [otp-87]', async () => {
		const complete = vi.fn();
		await renderOtp('(valueCompleteDetails)="complete($event)"', { complete });
		fireEvent.input(textboxes()[0], { target: { value: '12345' } });
		expect(complete).not.toHaveBeenCalled();
	});

	it('does not fire later for a stale controlled completion attempt [otp-88]', async () => {
		const complete = vi.fn();
		const view = await render(ControlledOtp);
		view.fixture.componentInstance.complete = complete;
		fireEvent.input(textboxes()[0], { target: { value: '123456' } });
		await view.fixture.whenStable();
		fireEvent.click(screen.getByRole('button', { name: 'Apply value' }));
		await view.fixture.whenStable();
		expect(joinedValue()).toBe('654321');
		expect(complete).not.toHaveBeenCalled();
	});

	it('fires after an asynchronously accepted controlled completion [otp-89]', async () => {
		vi.useFakeTimers();
		try {
			const complete = vi.fn();
			const view = await render(ControlledOtp);
			view.fixture.componentInstance.complete = complete;
			view.fixture.componentInstance.delay = 10;
			fireEvent.input(textboxes()[0], { target: { value: '123456' } });
			vi.runAllTimers();
			await view.fixture.whenStable();
			expect(complete).toHaveBeenCalledTimes(1);
			expect(complete.mock.calls[0]?.[0]).toEqual({ value: '123456', reason: 'input-change' });
		} finally {
			vi.useRealTimers();
		}
	});

	it('does not fire again when a controlled value changes from one complete value to another [otp-90]', async () => {
		const complete = vi.fn();
		const view = await render(ControlledOtp);
		view.fixture.componentInstance.complete = complete;
		view.fixture.componentInstance.value.set('123456');
		await view.fixture.whenStable();
		fireEvent.click(screen.getByRole('button', { name: 'Apply value' }));
		await view.fixture.whenStable();
		expect(joinedValue()).toBe('654321');
		expect(complete).not.toHaveBeenCalled();
	});

	it('does not move focus later for a stale controlled change [otp-114]', async () => {
		const view = await render(ControlledOtp);
		view.fixture.componentInstance.applied = '9';
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.input(inputs[0], { target: { value: '1' } });
		await view.fixture.whenStable();
		fireEvent.click(screen.getByRole('button', { name: 'Apply value' }));
		await view.fixture.whenStable();
		expect(document.activeElement).toBe(inputs[0]);
	});

	it('moves focus after an asynchronously accepted controlled change [otp-115]', async () => {
		const view = await render(ControlledOtp);
		view.fixture.componentInstance.delay = 10;
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.input(inputs[0], { target: { value: '1' } });
		await vi.waitFor(() => expect(view.fixture.componentInstance.value()).toBe('1'));
		await view.fixture.whenStable();
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('fires `input-change` when typing [otp-73]', async () => {
		const change = vi.fn();
		const details = vi.fn();
		await renderOtp('(valueChange)="change($event)" (valueChangeDetails)="details($event)"', { change, details });
		fireEvent.input(textboxes()[0], { target: { value: '1' } });
		expect(change).toHaveBeenCalledTimes(1);
		expect(change.mock.calls[0]?.[0]).toBe('1');
		expect(details).toHaveBeenCalledTimes(1);
		expect(details.mock.calls[0]?.[0].value).toBe('1');
		expect(details.mock.calls[0]?.[0].reason).toBe('input-change');
	});

	it('fills consecutive slots when pasting a code [otp-105]', async () => {
		const change = vi.fn();
		const details = vi.fn();
		await renderOtp('(valueChange)="change($event)" (valueChangeDetails)="details($event)"', { change, details });
		pasteText(textboxes()[0], '123456');
		expect(joinedValue()).toBe('123456');
		expect(change).toHaveBeenCalledTimes(1);
		expect(change.mock.calls[0]?.[0]).toBe('123456');
		expect(details).toHaveBeenCalledTimes(1);
		expect(details.mock.calls[0]?.[0].value).toBe('123456');
		expect(details.mock.calls[0]?.[0].reason).toBe('input-paste');
	});
});
