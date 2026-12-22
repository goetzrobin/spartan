import { type Provider } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnInputOtpImports } from '../../index';

export const OTP_LENGTH = 6;
export const otpImports = [...BrnInputOtpImports, ...BrnFieldImports];

export function otpSlots(count: number, attrs = ''): string {
	return Array.from({ length: count }, () => `<input brnInputOtpInput ${attrs} />`).join('');
}

export function otpTemplate(attrs = '', length = OTP_LENGTH): string {
	return `<brn-input-otp length="${length}" data-testid="root" ${attrs}>${otpSlots(length)}</brn-input-otp>`;
}

export function renderOtp(
	attrs = '',
	componentProperties: Record<string, unknown> = {},
	providers: Provider[] = [],
	length = OTP_LENGTH,
) {
	return render(otpTemplate(attrs, length), { imports: otpImports, componentProperties, providers });
}

type Box = HTMLInputElement;
export type OtpBoxes = readonly [Box, Box, Box, Box, Box, Box, Box, Box];

export function textboxes(): OtpBoxes {
	return screen.getAllByRole<HTMLInputElement>('textbox') as readonly Box[] as OtpBoxes;
}

export function slotValues(): string[] {
	return textboxes().map((input) => input.value);
}

export function joinedValue(): string {
	return slotValues().join('');
}

export function hiddenInput(): HTMLInputElement | null {
	return document.querySelector<HTMLInputElement>('input[brnInputOtpHiddenField]');
}

export function pasteText(target: HTMLElement, text: string): void {
	const clipboardData = new DataTransfer();
	clipboardData.setData('text/plain', text);
	const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
	Object.defineProperty(event, 'clipboardData', { value: clipboardData });
	fireEvent(target, event);
}

export function pasteWithError(target: HTMLElement, error: Error): void {
	const event = new Event('paste', { bubbles: true, cancelable: true });
	Object.defineProperty(event, 'clipboardData', {
		value: {
			getData() {
				throw error;
			},
		},
	});
	fireEvent(target, event);
}

export const modifierKeys = [
	['Ctrl', { ctrlKey: true }],
	['Cmd', { metaKey: true }],
] as const;
