import { InjectionToken, isDevMode } from '@angular/core';
import type { BrnInputOtpClipboard, BrnInputOtpKey, BrnInputOtpWarning } from './model/brn-input-otp-model';

const ANDROID = /android/i;
const PLAIN_TEXT = 'text/plain';

export const BRN_INPUT_OTP_ANDROID = new InjectionToken<boolean>('BrnInputOtpAndroid', {
	providedIn: 'root',
	factory: () => typeof navigator !== 'undefined' && ANDROID.test(navigator.userAgent),
});

const WARNINGS: Readonly<Record<BrnInputOtpWarning, string>> = {
	'unreadable-clipboard':
		'BrnInputOtpInput could not read clipboard text during paste handling. The browser refused access to the clipboard data. Fix: allow clipboard access, or type the code.',
	'invalid-length':
		'BrnInputOtp `length` must be a positive integer. The OTP cannot count, clamp or complete a value without it. Fix: set `length` to the number of slots, for example `length="6"`.',
	'slot-count':
		'BrnInputOtp `length` must match the number of rendered BrnInputOtpInput parts. The value is clamped and completed by `length`, not by the slots. Fix: render one `input[brnInputOtpInput]` per character, or change `length`.',
};

export const BRN_INPUT_OTP_FIRST_LABEL =
	'BrnInputOtpInput ignores `aria-label` on the first input. The first input is named by the label of the whole OTP field. Fix: use a `<label>` or a field label to name the OTP field.';

export function brnInputOtpWarn(warning: BrnInputOtpWarning): void {
	if (isDevMode()) console.warn(WARNINGS[warning]);
}

export function brnInputOtpWarnFirstLabel(): void {
	if (isDevMode()) console.warn(BRN_INPUT_OTP_FIRST_LABEL);
}

export function brnInputOtpClipboard(event: ClipboardEvent): BrnInputOtpClipboard {
	try {
		return { kind: 'text', text: event.clipboardData?.getData(PLAIN_TEXT) ?? '' };
	} catch {
		return { kind: 'unreadable' };
	}
}

export function brnInputOtpKey(event: KeyboardEvent, input: HTMLInputElement): BrnInputOtpKey {
	return {
		key: event.key,
		ctrlKey: event.ctrlKey,
		metaKey: event.metaKey,
		altKey: event.altKey,
		fullSelection: input.selectionStart === 0 && input.selectionEnd === input.value.length,
	};
}

export function brnInputOtpPreceding(
	element: HTMLElement,
	others: readonly { readonly element: HTMLElement }[],
): number {
	return others.filter((other) => other.element.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
		.length;
}

export function brnInputOtpStop(event: Event): void {
	event.preventDefault();
	event.stopPropagation();
}

export function brnInputOtpSubmit(form: HTMLFormElement | null): void {
	if (form !== null && typeof form.requestSubmit === 'function') form.requestSubmit();
}

export function brnInputOtpFormOf(
	document: Document,
	formId: string | undefined,
	fallback: HTMLFormElement | null,
): HTMLFormElement | null {
	if (formId === undefined) return fallback;
	const element = document.getElementById(formId);
	return element instanceof HTMLFormElement ? element : fallback;
}
