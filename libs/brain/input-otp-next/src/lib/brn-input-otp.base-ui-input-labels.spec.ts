import { render, screen } from '@testing-library/angular';
import { otpImports, otpSlots, renderOtp, textboxes } from './testing/brn-input-otp-testing.test';

const NATIVE_LABEL = `<label for="verification-code">Verification code</label>`;

function namedOtp(first = '', second = ''): string {
	return `${NATIVE_LABEL}<brn-input-otp id="verification-code" length="6">
		<input brnInputOtpInput ${first} /><input brnInputOtpInput ${second} />${otpSlots(4)}
	</brn-input-otp>`;
}

describe('BrnInputOtpInput, Base UI OTPFieldInput: state and labels', () => {
	it('marks each input as complete when all slots are filled [otp-44]', async () => {
		await renderOtp('defaultValue="123456"');
		for (const input of textboxes()) expect(input).toHaveAttribute('data-complete', '');
	});

	it('adds disabled and readonly state attributes to each slot [otp-45]', async () => {
		const view = await renderOtp('[disabled]="disabled" [readonly]="readonly"', { disabled: true, readonly: false });
		for (const input of textboxes()) expect(input).toHaveAttribute('data-disabled', '');
		await view.rerender({ componentProperties: { disabled: false, readonly: true } });
		for (const input of textboxes()) expect(input).toHaveAttribute('data-readonly', '');
	});

	it('applies the Field label to every slot [otp-46]', async () => {
		await render(
			`<div brnField>
				<label brnFieldLabel data-testid="label">Verification code</label>
				<p brnFieldDescription data-testid="description">Enter the code.</p>
				<brn-input-otp length="6">${otpSlots(6)}</brn-input-otp>
			</div>`,
			{ imports: otpImports },
		);
		const label = screen.getByTestId('label');
		const description = screen.getByTestId('description');
		for (const input of textboxes()) {
			expect(input).toHaveAttribute('aria-labelledby', label.id);
			expect(input).not.toHaveAttribute('aria-describedby', description.id);
		}
	});

	it('applies a native label to every slot [otp-47]', async () => {
		await render(namedOtp(), { imports: otpImports });
		for (const input of textboxes()) expect(input).toHaveAccessibleName('Verification code');
	});

	it('keeps the shared label on the first slot even if an aria-label is provided [otp-48]', async () => {
		await render(namedOtp('aria-label="Character 1 of 6"', 'aria-label="Character 2 of 6"'), { imports: otpImports });
		const inputs = textboxes();
		expect(inputs[0]).toHaveAccessibleName('Verification code');
		expect(inputs[0]).not.toHaveAttribute('aria-label', 'Character 1 of 6');
		expect(inputs[1]).toHaveAttribute('aria-label', 'Character 2 of 6');
	});

	it('warns when aria-label is provided on the first slot without an associated label [otp-49]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			await render(
				`<brn-input-otp length="6"><input brnInputOtpInput aria-label="Character 1 of 6" />${otpSlots(5)}</brn-input-otp>`,
				{ imports: otpImports },
			);
			expect(warn).toHaveBeenCalledTimes(1);
			expect(warn.mock.calls[0]?.[0]).toContain('BrnInputOtpInput ignores `aria-label` on the first input.');
		} finally {
			warn.mockRestore();
		}
	});

	it('does not warn for a first-slot aria-label when a native label is associated [otp-50]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			await render(namedOtp('aria-label="Character 1 of 6"'), { imports: otpImports });
			expect(warn).not.toHaveBeenCalled();
		} finally {
			warn.mockRestore();
		}
	});

	it('does not warn for a first-slot aria-label when a field label is associated [otp-51]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			await render(
				`<div brnField>
					<label brnFieldLabel>Verification code</label>
					<brn-input-otp length="6"><input brnInputOtpInput aria-label="Character 1 of 6" />${otpSlots(5)}</brn-input-otp>
				</div>`,
				{ imports: otpImports },
			);
			expect(warn).not.toHaveBeenCalled();
		} finally {
			warn.mockRestore();
		}
	});

	it('throws a descriptive error when rendered outside the OTP root [otp-52]', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			await expect(render(`<input brnInputOtpInput />`, { imports: otpImports })).rejects.toThrow(
				'BrnInputOtpInput: BrnInputOtp is missing. Input OTP parts must be placed within <brn-input-otp> or [brnInputOtpRoot].',
			);
		} finally {
			error.mockRestore();
		}
	});
});
