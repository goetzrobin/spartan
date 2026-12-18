import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { hiddenInput, otpImports, otpSlots } from './testing/brn-input-otp-testing.test';

interface Setup {
	readonly length?: number;
	readonly attrs?: string;
	readonly slotAttrs?: string;
}

async function setup({ length = 6, attrs = '', slotAttrs = '' }: Setup = {}) {
	const slots = Array.from(
		{ length },
		(_, index) => `<input brnInputOtpInput data-testid="slot-${index}" ${slotAttrs} />`,
	).join('');
	const view = await render(`<brn-input-otp data-testid="root" length="${length}" ${attrs}>${slots}</brn-input-otp>`, {
		imports: otpImports,
	});
	const slot = (index: number): HTMLInputElement => screen.getByTestId<HTMLInputElement>(`slot-${index}`);
	const value = async (): Promise<string> => {
		await view.fixture.whenStable();
		return hiddenInput()?.value ?? '';
	};
	return {
		view,
		get user() {
			return userEvent.setup();
		},
		slot,
		value,
	};
}

describe('BrnInputOtp, 1.x brn-input-otp.spec.ts on input-otp-next', () => {
	it('supports the brn-input-otp element selector [old-otp-1, ng-otp-7]', async () => {
		await render(`<brn-input-otp length="3">${otpSlots(3)}</brn-input-otp>`, { imports: otpImports });
		expect(document.querySelector('brn-input-otp')).toHaveAttribute('role', 'group');
		expect(screen.getAllByRole('textbox')).toHaveLength(3);
	});

	it('renders with correct number of slots [old-otp-2]', async () => {
		await setup();
		expect(screen.getAllByRole('textbox')).toHaveLength(6);
	});

	it('renders with default input mode numeric [old-otp-4]', async () => {
		const { slot } = await setup();
		expect(slot(0)).toHaveAttribute('inputmode', 'numeric');
	});

	it('starts empty [old-otp-5]', async () => {
		const { value } = await setup();
		expect(await value()).toBe('');
	});

	it('accepts typed input up to length [old-otp-6]', async () => {
		const { user, slot, value } = await setup();
		await user.click(slot(0));
		await user.keyboard('123456');
		expect(await value()).toBe('123456');
	});

	it('displays characters in slots [old-otp-7]', async () => {
		const { user, slot } = await setup({ length: 4 });
		await user.click(slot(0));
		await user.keyboard('1234');
		expect([0, 1, 2, 3].map((index) => slot(index).value)).toEqual(['1', '2', '3', '4']);
	});

	it('moves caret as user types [old-otp-10]', async () => {
		const { user, slot } = await setup({ length: 4 });
		await user.click(slot(0));
		expect(slot(0)).toHaveAttribute('data-caret');
		await user.keyboard('1');
		expect(slot(0)).not.toHaveAttribute('data-active');
		expect(slot(1)).toHaveAttribute('data-active');
		expect(slot(1)).toHaveAttribute('data-caret');
		await user.keyboard('2');
		expect(slot(2)).toHaveAttribute('data-active');
		expect(slot(2)).toHaveAttribute('data-caret');
	});

	it('shows caret in last slot when complete [old-otp-11]', async () => {
		const { user, slot } = await setup({ length: 4 });
		await user.click(slot(0));
		await user.keyboard('1234');
		expect(slot(3)).toHaveAttribute('data-active');
		expect(slot(3)).not.toHaveAttribute('data-caret');
	});

	it('does not mask empty slots [old-otp-14, ng-otp-9]', async () => {
		const { slot } = await setup({ length: 4, attrs: 'mask' });
		expect(slot(0)).toHaveAttribute('type', 'password');
		expect(slot(0)).toHaveValue('');
	});

	it('filters characters that do not match the pattern [old-otp-15]', async () => {
		const { user, slot, value } = await setup({ length: 4, attrs: 'validationType="numeric"' });
		await user.click(slot(0));
		await user.keyboard('1a2b3');
		expect(await value()).toBe('123');
		expect(slot(0)).toHaveValue('1');
		expect(slot(2)).toHaveValue('3');
	});

	it('filters pasted characters [old-otp-16]', async () => {
		const { user, slot, value } = await setup({ length: 4, attrs: 'validationType="numeric"' });
		await user.click(slot(0));
		await user.paste('1a2b34');
		expect(await value()).toBe('1234');
	});

	it('normalizes an external value [old-otp-17]', async () => {
		const { slot, value } = await setup({ length: 4, attrs: 'value="12a3"' });
		expect(await value()).toBe('123');
		expect(slot(0)).toHaveValue('1');
		expect(slot(2)).toHaveValue('3');
	});

	it('supports alphanumeric patterns [old-otp-18]', async () => {
		const { user, slot, value } = await setup({ length: 4, attrs: 'validationType="alphanumeric"' });
		await user.click(slot(0));
		await user.keyboard('a1B2!');
		expect(await value()).toBe('a1B2');
	});

	it('handles paste with exact length [old-otp-22]', async () => {
		const { user, slot, value } = await setup({ length: 4 });
		await user.click(slot(0));
		await user.paste('1234');
		expect(await value()).toBe('1234');
	});

	it('handles paste with content longer than length [old-otp-23]', async () => {
		const { user, slot, value } = await setup({ length: 4 });
		await user.click(slot(0));
		await user.paste('123456789');
		expect(await value()).toBe('1234');
	});

	it('handles paste with content shorter than length [old-otp-24]', async () => {
		const { user, slot, value } = await setup({ length: 4 });
		await user.click(slot(0));
		await user.paste('12');
		expect(await value()).toBe('12');
	});

	it('displays pasted content in slots [old-otp-25]', async () => {
		const { user, slot } = await setup({ length: 4 });
		await user.click(slot(0));
		await user.paste('1234');
		expect([0, 1, 2, 3].map((index) => slot(index).value)).toEqual(['1', '2', '3', '4']);
	});

	it('reflects forceInvalid as aria-invalid on the input [old-otp-26, ng-otp-4]', async () => {
		const { slot } = await setup({ length: 4, attrs: 'forceInvalid' });
		for (const index of [0, 1, 2, 3]) expect(slot(index)).toHaveAttribute('aria-invalid', 'true');
	});

	it('lets the input override aria-invalid [old-otp-27, ng-otp-5]', async () => {
		const { slot } = await setup({ length: 4, attrs: 'forceInvalid', slotAttrs: 'aria-invalid="false"' });
		expect(slot(0)).not.toHaveAttribute('aria-invalid');
	});

	it('applies a manual aria-describedby without a Field [old-otp-28]', async () => {
		const { slot } = await setup({ length: 4, slotAttrs: 'aria-describedby="otp-hint"' });
		expect(slot(0)).toHaveAttribute('aria-describedby', 'otp-hint');
	});

	it('disables input when disabled prop is true [old-otp-29]', async () => {
		const { slot } = await setup({ attrs: 'disabled' });
		expect(slot(0)).toBeDisabled();
	});

	it('does not accept input when disabled [old-otp-30]', async () => {
		const { user, slot, value } = await setup({ attrs: 'disabled' });
		await user.click(slot(0));
		await user.keyboard('123');
		expect(await value()).toBe('');
	});

	it('autofocus input [old-otp-31, ng-otp-6]', async () => {
		const { view, slot } = await setup({ attrs: 'autofocus' });
		await view.fixture.whenStable();
		expect(slot(0)).toHaveFocus();
	});

	it('input should not be autofocused if not explicitly requested [old-otp-32, ng-otp-6]', async () => {
		const { slot } = await setup();
		expect(slot(0)).not.toHaveFocus();
	});

	it('applies focus state when focused [old-otp-33]', async () => {
		const { user, slot } = await setup();
		await user.click(slot(0));
		expect(slot(0)).toHaveFocus();
		expect(screen.getByTestId('root')).toHaveAttribute('data-focused');
	});

	it('removes focus state on blur [old-otp-34]', async () => {
		const { user, slot } = await setup();
		await user.click(slot(0));
		expect(slot(0)).toHaveFocus();
		await user.tab();
		expect(slot(0)).not.toHaveFocus();
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
	});

	it('marks active slot correctly [old-otp-35]', async () => {
		const { user, slot } = await setup({ length: 4 });
		await user.click(slot(0));
		expect(slot(0)).toHaveAttribute('data-active');
		await user.keyboard('12');
		expect(slot(0)).not.toHaveAttribute('data-active');
		expect(slot(1)).not.toHaveAttribute('data-active');
		expect(slot(2)).toHaveAttribute('data-active');
	});

	it('shows fake caret only in current slot [old-otp-36]', async () => {
		const { user, slot } = await setup({ length: 4 });
		await user.click(slot(0));
		expect(slot(0)).toHaveAttribute('data-caret');
		expect(slot(1)).not.toHaveAttribute('data-caret');
		await user.keyboard('1');
		expect(slot(0)).not.toHaveAttribute('data-caret');
		expect(slot(1)).toHaveAttribute('data-caret');
		expect(slot(2)).not.toHaveAttribute('data-caret');
	});

	it('does not show caret when input is complete [old-otp-37]', async () => {
		const { user, slot } = await setup({ length: 4 });
		await user.click(slot(0));
		await user.keyboard('1234');
		for (const index of [0, 1, 2, 3]) expect(slot(index)).not.toHaveAttribute('data-caret');
	});

	it('renders empty slots correctly [old-otp-38]', async () => {
		const { slot } = await setup({ length: 4 });
		for (const index of [0, 1, 2, 3]) expect(slot(index)).toHaveValue('');
	});

	it('renders partially filled slots correctly [old-otp-39]', async () => {
		const { user, slot } = await setup({ length: 4 });
		await user.click(slot(0));
		await user.keyboard('12');
		expect([0, 1, 2, 3].map((index) => slot(index).value)).toEqual(['1', '2', '', '']);
	});

	it.each([
		['numeric', 'numeric', 'old-otp-40'],
		['text', 'text', 'old-otp-41'],
		['tel', 'tel', 'old-otp-42'],
	])('supports %s input mode [old-otp-40, old-otp-41, old-otp-42]', async (mode, expected) => {
		const { slot } = await setup({ attrs: `inputMode="${mode}"` });
		expect(slot(0)).toHaveAttribute('inputmode', expected);
	});

	it.each([
		[4, '1234'],
		[8, '12345678'],
	])('works with %i digits [old-otp-43, old-otp-44, ng-otp-11]', async (length, code) => {
		const { user, slot, value } = await setup({ length });
		await user.click(slot(0));
		await user.keyboard(code);
		expect(await value()).toBe(code);
		expect(slot(length - 1)).toHaveValue(code.at(-1));
	});

	it.each([3, 5, 7])('creates correct number of slots for length %i [old-otp-45, ng-otp-11]', async (length) => {
		await setup({ length });
		expect(screen.getAllByRole('textbox')).toHaveLength(length);
	});
});
