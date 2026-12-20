import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnInputOtpImports } from '../index';
import { joinedValue, otpImports, otpSlots, renderOtp, textboxes } from './testing/brn-input-otp-testing.test';

@Component({
	selector: 'brn-test-trailing-otp',
	imports: [BrnInputOtpImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-input-otp [length]="keys().length" [value]="value()" (valueChange)="value.set($event)">
			@for (key of keys(); track key) {
				<input brnInputOtpInput />
			}
		</brn-input-otp>
	`,
})
class TrailingSlots {
	public readonly keys = signal([0, 1, 2, 3, 4, 5]);
	public readonly value = signal('123456');
}

@Component({
	selector: 'brn-test-cleared-otp',
	imports: [BrnInputOtpImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-input-otp length="6" [value]="value()" (valueChange)="value.set($event)" (valueComplete)="completed()">
			@for (slot of slots; track slot) {
				<input brnInputOtpInput />
			}
		</brn-input-otp>
		<button type="button" (click)="value.set('')">Clear</button>
	`,
})
class ClearedOtp {
	public readonly slots = [0, 1, 2, 3, 4, 5];
	public readonly value = signal('');
	public clearAfter = -1;

	protected completed(): void {
		if (this.clearAfter >= 0) setTimeout(() => this.value.set(''), this.clearAfter);
	}
}

describe('BrnInputOtp, Base UI OTPFieldRoot: field and accessibility', () => {
	it('associates the field label with the first slot [otp-91]', async () => {
		await render(
			`<div brnField><label brnFieldLabel>Verification code</label><brn-input-otp length="6">${otpSlots(6)}</brn-input-otp></div>`,
			{
				imports: otpImports,
			},
		);
		expect(screen.getByText('Verification code')).toHaveAttribute('for', textboxes()[0].id);
	});

	it('combines external and field descriptions in order without repeating ids [otp-92]', async () => {
		await render(
			`<div brnField>
				<p id="external-description">Use your backup phone.</p>
				<label brnFieldLabel data-testid="label">Verification code</label>
				<p brnFieldDescription id="説明">Enter the code.</p>
				<p brnFieldDescription id="expiry">It expires in five minutes.</p>
				<brn-input-otp length="6" [aria-describedby]="describedBy">${otpSlots(6)}</brn-input-otp>
			</div>`,
			{
				imports: otpImports,
				componentProperties: { describedBy: '\t external-description\n説明  external-description ' },
			},
		);
		const group = screen.getByRole('group', {
			name: 'Verification code',
			description: 'Use your backup phone. Enter the code. It expires in five minutes.',
		});
		expect(group).toHaveAttribute('aria-labelledby', screen.getByTestId('label').id);
		expect(group).toHaveAttribute('aria-describedby', 'external-description 説明 expiry');
	});

	it('validates the latest value only after focus leaves the OTP field in onBlur mode [otp-93]', async () => {
		const validate = vi.fn(() => null);
		await render(
			`<form brnForm>
				<div brnField name="otp" validationMode="onBlur" [validate]="validate">
					<brn-input-otp length="6" validationType="none">${otpSlots(6)}</brn-input-otp>
				</div>
			</form>
			<button type="button">Outside</button>`,
			{ imports: otpImports, componentProperties: { validate } },
		);
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.input(inputs[0], { target: { value: '1' } });
		inputs[2].focus();
		expect(validate).not.toHaveBeenCalled();
		screen.getByRole('button', { name: 'Outside' }).focus();
		expect(validate).toHaveBeenCalledTimes(1);
		expect(validate.mock.calls[0]).toEqual(['1', { otp: '1' }]);
	});

	it('forwards root `aria-describedby` to the group [otp-94]', async () => {
		await renderOtp('aria-describedby="description-id"');
		expect(screen.getByRole('group')).toHaveAttribute('aria-describedby', 'description-id');
	});

	it('omits aria-describedby when there are no description ids [otp-167]', async () => {
		const { rerender } = await renderOtp('[aria-describedby]="describedBy"', { describedBy: undefined });
		const group = screen.getByRole('group');
		expect(group).not.toHaveAttribute('aria-describedby');
		await rerender({ componentProperties: { describedBy: ' \t\n ' } });
		expect(group).not.toHaveAttribute('aria-describedby');
	});

	it('forwards root `aria-labelledby` to the group only [otp-95]', async () => {
		await render(
			`<span id="label-id">Verification code</span><brn-input-otp length="6" aria-labelledby="label-id">${otpSlots(6)}</brn-input-otp>`,
			{
				imports: otpImports,
			},
		);
		const group = screen.getByRole('group', { name: 'Verification code' });
		expect(group).toHaveAttribute('aria-labelledby', 'label-id');
		for (const input of textboxes()) expect(input).not.toHaveAttribute('aria-labelledby', 'label-id');
	});

	it('applies the default autocomplete to the first slot only [otp-96]', async () => {
		await renderOtp();
		const inputs = textboxes();
		expect(inputs[0]).toHaveAttribute('autocomplete', 'one-time-code');
		expect(inputs[1]).toHaveAttribute('autocomplete', 'off');
	});

	it('allows overriding the autocomplete attribute [otp-97]', async () => {
		await renderOtp('autoComplete="off" name="otp"');
		expect(textboxes()[0]).toHaveAttribute('autocomplete', 'off');
		expect(document.querySelector('input[name="otp"]')).toHaveAttribute('autocomplete', 'off');
	});

	it('disables every slot and prevents value changes [otp-98]', async () => {
		const change = vi.fn();
		await renderOtp('disabled (valueChange)="change($event)"', { change });
		const [first] = textboxes();
		expect(first).toBeDisabled();
		expect(screen.getByRole('group')).toHaveAttribute('data-disabled', '');
		fireEvent.input(first, { target: { value: '1' } });
		expect(joinedValue()).toBe('');
		expect(change).not.toHaveBeenCalled();
	});

	it('marks every slot as readonly and prevents value changes [otp-99]', async () => {
		const change = vi.fn();
		await renderOtp('readonly (valueChange)="change($event)"', { change });
		const [first] = textboxes();
		expect(first).toHaveAttribute('readonly');
		expect(screen.getByRole('group')).toHaveAttribute('data-readonly', '');
		fireEvent.input(first, { target: { value: '1' } });
		expect(joinedValue()).toBe('');
		expect(change).not.toHaveBeenCalled();
	});

	it('tracks focus state when a readonly slot receives focus [otp-100]', async () => {
		const view = await renderOtp('readonly');
		textboxes()[0].focus();
		await view.fixture.whenStable();
		expect(screen.getByRole('group')).toHaveAttribute('data-focused', '');
	});

	it('renders password slot inputs when enabled [otp-101]', async () => {
		await renderOtp('defaultValue="123" mask');
		expect(document.querySelectorAll('input[type="password"]')).toHaveLength(6);
	});

	it('allows overriding the input type on individual slots [otp-102]', async () => {
		await render(`<brn-input-otp length="1" mask><input brnInputOtpInput type="tel" /></brn-input-otp>`, {
			imports: otpImports,
		});
		expect(screen.getByRole('textbox')).toHaveAttribute('type', 'tel');
	});
});

describe('BrnInputOtp, Base UI OTPFieldRoot: interactions', () => {
	it('fills consecutive slots when typing multiple characters into the first input [otp-103]', async () => {
		await renderOtp();
		fireEvent.input(textboxes()[0], { target: { value: '123456' } });
		expect(joinedValue()).toBe('123456');
	});

	it('replaces consecutive slots when typing multiple characters into a later input [otp-104]', async () => {
		await renderOtp('defaultValue="123456"');
		fireEvent.input(textboxes()[2], { target: { value: '99' } });
		expect(joinedValue()).toBe('129956');
	});

	it.each([
		['cleared', '', 0],
		['shortened', '12', 2],
	] as const)(
		'moves focus to the first empty slot when a controlled value is %s while focused [otp-106]',
		async (_, next, index) => {
			const view = await renderOtp('[value]="value"', { value: '111111' });
			const inputs = textboxes();
			inputs[5].focus();
			expect(inputs[5]).toHaveFocus();
			await view.rerender({ componentProperties: { value: next } });
			await view.fixture.whenStable();
			expect(inputs[index]).toHaveFocus();
			expect(inputs[index]).toHaveAttribute('tabindex', '0');
			expect(inputs[5]).toHaveAttribute('tabindex', '-1');
		},
	);

	it('keeps focus on the tab stop when leading slots unmount as the value is cleared [otp-107]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			const view = await render(TrailingSlots);
			const last = textboxes()[5];
			last.focus();
			expect(last).toHaveFocus();
			view.fixture.componentInstance.keys.set([3, 4, 5]);
			view.fixture.componentInstance.value.set('');
			await view.fixture.whenStable();
			const inputs = textboxes();
			expect(inputs).toHaveLength(3);
			expect(inputs[0]).toHaveFocus();
			expect(inputs[0]).toHaveAttribute('tabindex', '0');
			expect(inputs[2]).toHaveAttribute('tabindex', '-1');
		} finally {
			warn.mockRestore();
		}
	});

	it('keeps focus on a slot that is still reachable after a controlled value shrinks [otp-108]', async () => {
		const view = await renderOtp('[value]="value"', { value: '111111' });
		const inputs = textboxes();
		inputs[1].focus();
		await view.rerender({ componentProperties: { value: '111' } });
		await view.fixture.whenStable();
		expect(inputs[1]).toHaveFocus();
	});

	it('does not move focus into the field when the value is cleared while focus is outside [otp-109]', async () => {
		const view = await render(ClearedOtp);
		view.fixture.componentInstance.value.set('111111');
		await view.fixture.whenStable();
		const button = screen.getByRole('button', { name: 'Clear' });
		button.focus();
		fireEvent.click(button);
		await view.fixture.whenStable();
		expect(joinedValue()).toBe('');
		expect(button).toHaveFocus();
	});

	it('accepts typing and Backspace after a controlled clear while focused [otp-110]', async () => {
		const view = await render(ClearedOtp);
		view.fixture.componentInstance.clearAfter = 30;
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.input(inputs[0], { target: { value: '111111' } });
		expect(inputs[5]).toHaveFocus();
		await vi.waitFor(() => expect(joinedValue()).toBe(''));
		await view.fixture.whenStable();
		expect(inputs[0]).toHaveFocus();
		fireEvent.input(inputs[0], { target: { value: '9' } });
		expect(inputs[1]).toHaveFocus();
		fireEvent.input(inputs[1], { target: { value: '8' } });
		expect(joinedValue()).toBe('98');
		expect(inputs[2]).toHaveFocus();
		fireEvent.keyDown(inputs[2], { key: 'Backspace' });
		expect(inputs[1]).toHaveFocus();
		fireEvent.keyDown(inputs[1], { key: 'Backspace' });
		expect(joinedValue()).toBe('');
		expect(inputs[0]).toHaveFocus();
	});

	it('does not change the value for Delete on an empty slot [otp-112]', async () => {
		const change = vi.fn();
		await renderOtp('defaultValue="1" (valueChange)="change($event)"', { change });
		const inputs = textboxes();
		inputs[1].focus();
		fireEvent.keyDown(inputs[1], { key: 'Delete' });
		expect(joinedValue()).toBe('1');
		expect(change).not.toHaveBeenCalled();
	});

	it('does not change the value for Backspace on an already-empty first slot [otp-113]', async () => {
		const change = vi.fn();
		await renderOtp('(valueChange)="change($event)"', { change });
		const [first] = textboxes();
		first.focus();
		fireEvent.keyDown(first, { key: 'Backspace' });
		expect(joinedValue()).toBe('');
		expect(document.activeElement).toBe(first);
		expect(change).not.toHaveBeenCalled();
	});
});
