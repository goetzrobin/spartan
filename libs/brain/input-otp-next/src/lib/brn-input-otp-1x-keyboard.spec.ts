import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { hiddenInput, otpImports, pasteText } from './testing/brn-input-otp-testing.test';

async function setup(length: number, slotAttrs = '') {
	const slots = Array.from(
		{ length },
		(_, index) => `<input brnInputOtpInput data-testid="slot-${index}" ${slotAttrs} />`,
	).join('');
	const view = await render(`<brn-input-otp length="${length}">${slots}</brn-input-otp>`, { imports: otpImports });
	return {
		slot: (index: number): HTMLInputElement => screen.getByTestId<HTMLInputElement>(`slot-${index}`),
		value: async (): Promise<string> => {
			await view.fixture.whenStable();
			return hiddenInput()?.value ?? '';
		},
	};
}

describe('BrnInputOtp, 1.x brn-input-otp.spec.ts on input-otp-next with a real keyboard', () => {
	it('enforces length [old-otp-8, ng-otp-1]', async () => {
		const { slot, value } = await setup(4);
		await userEvent.click(slot(0));
		await userEvent.keyboard('123456789');
		expect(await value()).toBe('1239');
	});

	it('replaces last character when exceeding length [old-otp-9, ng-otp-1]', async () => {
		const { slot, value } = await setup(4);
		await userEvent.click(slot(0));
		await userEvent.keyboard('1234');
		expect(await value()).toBe('1234');
		await userEvent.keyboard('5');
		expect(await value()).toBe('1235');
	});

	it('does not call setSelectionRange on unsupported input types [old-otp-19, ng-otp-3]', async () => {
		const { slot, value } = await setup(4, 'type="number"');
		await userEvent.click(slot(0));
		await userEvent.keyboard('12345');
		expect(await value()).toBe('1235');
		pasteText(slot(0), '123456');
		expect(await value()).toBe('1234');
	});
});
