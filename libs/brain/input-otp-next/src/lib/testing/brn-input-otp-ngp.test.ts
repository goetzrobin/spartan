import { render, screen } from '@testing-library/angular';
import { hiddenInput, otpImports } from './brn-input-otp-testing.test';

export function ngpSlots(count: number): string {
	return Array.from({ length: count }, (_, index) => `<input brnInputOtpInput data-testid="slot-${index}" />`).join('');
}

export function renderNgp(count: number, attrs = '', componentProperties: Record<string, unknown> = {}) {
	return render(
		`<brn-input-otp data-testid="input-otp" length="${count}" ${attrs}>${ngpSlots(count)}</brn-input-otp>`,
		{
			imports: otpImports,
			componentProperties,
		},
	);
}

export function ngpSlot(index: number): HTMLInputElement {
	const slot = screen.getByTestId(`slot-${index}`);
	if (!(slot instanceof HTMLInputElement)) throw new Error(`slot-${index} is not an input`);
	return slot;
}

export function ngpHidden(): HTMLInputElement {
	const input = hiddenInput();
	if (input === null) throw new Error('The hidden input is missing');
	return input;
}
