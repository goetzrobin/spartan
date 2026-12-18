import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnInputOtpImports } from '../index';
import { otpImports, otpSlots, renderOtp, textboxes } from './testing/brn-input-otp-testing.test';

@Component({
	selector: 'brn-test-field-otp',
	imports: [BrnInputOtpImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			@if (mounted()) {
				<brn-input-otp data-testid="first" length="6" [disabled]="disabled()">
					@for (slot of slots; track slot) {
						<input brnInputOtpInput />
					}
				</brn-input-otp>
			}
		</div>
	`,
})
class FieldOtp {
	public readonly slots = [0, 1, 2, 3, 4, 5];
	public readonly mounted = signal(true);
	public readonly disabled = signal(false);
}

@Component({
	selector: 'brn-test-slot-otp',
	imports: [BrnInputOtpImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			<brn-input-otp data-testid="otp" [length]="length()" [defaultValue]="defaultValue">
				@if (firstMounted()) {
					<input brnInputOtpInput />
				}
				<input brnInputOtpInput />
				<input brnInputOtpInput />
			</brn-input-otp>
		</div>
	`,
})
class SlotOtp {
	public readonly firstMounted = signal(true);
	public readonly length = signal(3);
	public defaultValue = '';
}

describe('BrnInputOtp, Base UI OTPFieldRoot: [data-focused] without a blur event', () => {
	it('is removed when the focused field becomes disabled [otp-138]', async () => {
		const view = await render(FieldOtp);
		textboxes()[0].focus();
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
		expect(screen.getByTestId('first')).toHaveAttribute('data-focused', '');
		view.fixture.componentInstance.disabled.set(true);
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
		expect(screen.getByTestId('first')).not.toHaveAttribute('data-focused');
	});

	it('is removed when the focused field unmounts [otp-139]', async () => {
		const view = await render(FieldOtp);
		textboxes()[0].focus();
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
		view.fixture.componentInstance.mounted.set(false);
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
	});

	it('is kept when a previously focused slot unmounts after focus moves to a sibling [otp-140]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			const view = await render(SlotOtp, { componentProperties: { defaultValue: '1' } });
			const [first, second] = textboxes();
			first.focus();
			second.focus();
			await view.fixture.whenStable();
			expect(second).toHaveFocus();
			expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
			expect(screen.getByTestId('otp')).toHaveAttribute('data-focused', '');
			view.fixture.componentInstance.firstMounted.set(false);
			view.fixture.componentInstance.length.set(2);
			await view.fixture.whenStable();
			expect(second).toHaveFocus();
			expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
			expect(screen.getByTestId('otp')).toHaveAttribute('data-focused', '');
		} finally {
			warn.mockRestore();
		}
	});

	it('is removed when the focused slot unmounts but its field remains [otp-141]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			const view = await render(SlotOtp);
			textboxes()[0].focus();
			await view.fixture.whenStable();
			expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
			expect(screen.getByTestId('otp')).toHaveAttribute('data-focused', '');
			view.fixture.componentInstance.firstMounted.set(false);
			await view.fixture.whenStable();
			expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
			expect(screen.getByTestId('otp')).not.toHaveAttribute('data-focused');
		} finally {
			warn.mockRestore();
		}
	});
});

describe('BrnInputOtp, Base UI OTPFieldRoot: root state and warnings', () => {
	it('updates standalone filled and focused state on the root [otp-142]', async () => {
		const view = await renderOtp();
		const root = screen.getByTestId('root');
		const [first] = textboxes();
		expect(root).not.toHaveAttribute('data-filled');
		expect(root).not.toHaveAttribute('data-focused');
		first.focus();
		await view.fixture.whenStable();
		expect(root).toHaveAttribute('data-focused', '');
		fireEvent.input(first, { target: { value: '1' } });
		expect(root).toHaveAttribute('data-filled', '');
		fireEvent.focusOut(first);
		expect(root).not.toHaveAttribute('data-focused');
	});

	it('sets `data-complete` when all slots are filled [otp-143]', async () => {
		await renderOtp('defaultValue="123456"');
		expect(screen.getByTestId('root')).toHaveAttribute('data-complete', '');
	});

	it('renders a fallback hidden input id when name is not provided [otp-144]', async () => {
		await renderOtp('id="verification-code"');
		expect(document.querySelector('#verification-code-hidden-input')).not.toBeNull();
	});

	it('warns when length does not match the rendered input count [otp-145]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			await render(`<brn-input-otp length="6">${otpSlots(5)}</brn-input-otp>`, { imports: otpImports });
			expect(warn.mock.calls.length).toBe(1);
			expect(warn.mock.calls[0]?.[0]).toContain(
				'BrnInputOtp `length` must match the number of rendered BrnInputOtpInput parts.',
			);
			expect(warn.mock.calls[0]?.[0]).toContain('Received `length=6` but rendered 5 inputs');
		} finally {
			warn.mockRestore();
		}
	});

	it('warns with singular input wording when one input is rendered [otp-146]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			await render(`<brn-input-otp length="2">${otpSlots(1)}</brn-input-otp>`, { imports: otpImports });
			expect(warn).toHaveBeenCalledTimes(1);
			expect(warn.mock.calls[0]?.[0]).toContain('Received `length=2` but rendered 1 input,');
		} finally {
			warn.mockRestore();
		}
	});

	it.each([0, -1, 3.7, Number.NaN, Number.POSITIVE_INFINITY])(
		'warns when length is not a positive integer (%p) [otp-147]',
		async (length) => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
			try {
				await render(`<brn-input-otp [length]="length"></brn-input-otp>`, {
					imports: otpImports,
					componentProperties: { length },
				});
				expect(warn).toHaveBeenCalledTimes(1);
				expect(warn.mock.calls[0]?.[0]).toContain(
					`BrnInputOtp \`length\` must be a positive integer. Received \`length=${String(length)}\``,
				);
			} finally {
				warn.mockRestore();
			}
		},
	);

	it('grows the unnamed hidden input from zero size to an on-screen 1px box when reported invalid [otp-55]', async () => {
		const view = await renderOtp('required');
		const input = view.container.querySelector<HTMLInputElement>('input[aria-hidden]');
		expect(input).not.toBeNull();
		if (input === null) return;
		input.setCustomValidity('Invalid');
		expect(input.validity.valid).toBe(false);
		const rect = () => {
			const { top, width, height } = input.getBoundingClientRect();
			return { top, width, height };
		};
		expect(rect()).toEqual({ top: 0, width: 0, height: 0 });
		input.reportValidity();
		await view.fixture.whenStable();
		expect(rect()).toEqual({ top: 0, width: 1, height: 1 });
	});
});
