import { InjectionToken, isDevMode } from '@angular/core';
import type { BrnInputOtpClipboard, BrnInputOtpKey, BrnInputOtpWarning } from './model/brn-input-otp-model';

const ANDROID = /android/i;

export const BRN_INPUT_OTP_PINNED_INPUT =
	'position: fixed; top: 0; left: 0; clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0; padding: 0; margin: 0; width: 0; height: 0;';

export const BRN_INPUT_OTP_GROWN_INPUT =
	'position: fixed; top: 0; left: 0; clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0; padding: 0; margin: 0; width: 1px; height: 1px;';
const PLAIN_TEXT = 'text/plain';

export const BRN_INPUT_OTP_ANDROID = new InjectionToken<boolean>('BrnInputOtpAndroid', {
	providedIn: 'root',
	factory: () => typeof navigator !== 'undefined' && ANDROID.test(navigator.userAgent),
});

function inputs(count: number): string {
	return count === 1 ? '1 input' : `${count} inputs`;
}

const BRN_INPUT_OTP_FIRST_LABEL =
	'BrnInputOtpInput ignores `aria-label` on the first input. The first input is named by the label of the whole OTP field. Fix: use a `<label>` or a field label to name the OTP field.';

export function brnInputOtpWarn(warning: BrnInputOtpWarning, length: number, count: number): void {
	if (!isDevMode()) return;
	switch (warning) {
		case 'unreadable-clipboard': {
			console.warn(
				'BrnInputOtpInput could not read clipboard text during paste handling. The browser refused access to the clipboard data. Fix: allow clipboard access for the page, or type the code into `input[brnInputOtpInput]`.',
			);
			return;
		}
		case 'invalid-length': {
			console.warn(
				`BrnInputOtp \`length\` must be a positive integer. Received \`length=${String(length)}\`, so the OTP cannot count, clamp or complete a value. Fix: set \`length\` to the number of slots, for example \`length="6"\`.`,
			);
			return;
		}
		case 'slot-count': {
			console.warn(
				`BrnInputOtp \`length\` must match the number of rendered BrnInputOtpInput parts. Received \`length=${length}\` but rendered ${inputs(count)}, and the value is clamped and completed by \`length\`. Fix: render one \`input[brnInputOtpInput]\` per character, or change \`length\`.`,
			);
			return;
		}
	}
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

export function brnInputOtpWatchRelease(
	document: Document,
	alive: AbortSignal,
	released: (type: 'pointer-released' | 'pointer-cancelled') => void,
): void {
	const watch = new AbortController();
	const signal = AbortSignal.any([watch.signal, alive]);
	const end = (type: 'pointer-released' | 'pointer-cancelled') => () => {
		watch.abort();
		released(type);
	};
	document.addEventListener('pointerup', end('pointer-released'), { signal });
	document.addEventListener('pointercancel', end('pointer-cancelled'), { signal });
}
