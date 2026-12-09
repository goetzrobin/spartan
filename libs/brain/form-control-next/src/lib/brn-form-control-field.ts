import { HostAttributeToken } from '@angular/core';
import {
	type BrnFieldFormsFacts,
	brnFieldRepresentative,
	type BrnFieldValidatable,
} from '@spartan-ng/brain/field-next';
import type { BrnFormControlFieldState } from './brn-form-control-token';

export const BRN_REQUIRED_ATTRIBUTE = new HostAttributeToken('required');

const FOCUSABLE = 'button:not(:disabled):not([data-parent]),[tabindex="0"]:not([aria-disabled="true"])';
const NATIVE_INPUT = 'input';
const FORM = 'form';

function nearestFocusable(from: Element, host: HTMLElement): HTMLElement | null {
	for (let node: Element | null = from.parentElement; node !== null; node = node.parentElement) {
		const found = node.matches(FOCUSABLE) ? node : node.querySelector(FOCUSABLE);
		if (found instanceof HTMLElement) return found;
		if (node === host) return null;
	}
	return null;
}

export function brnFormControlFocusTarget(host: HTMLElement): HTMLElement | null {
	if (host.matches(FOCUSABLE)) return host;
	const invalid = brnFormControlValidatable(host);
	const near = invalid !== null && !invalid.validity.valid ? nearestFocusable(invalid, host) : null;
	return near ?? host.querySelector<HTMLElement>(FOCUSABLE);
}

export function brnFormControlValidatable(host: HTMLElement): BrnFieldValidatable | null {
	const inputs = Array.from(host.querySelectorAll<HTMLInputElement>(NATIVE_INPUT));
	return brnFieldRepresentative(inputs, host.closest(FORM));
}

export function brnFormControlFieldState(
	forms: BrnFieldFormsFacts | null,
	spartanInvalid: boolean,
): BrnFormControlFieldState | null {
	if (forms === null) return null;
	return {
		dirty: forms.dirty,
		errors:
			forms.errors.length === 0 ? null : Object.fromEntries(forms.errors.map((error) => [error.key, error.message])),
		invalid: forms.status === 'invalid',
		spartanInvalid,
		touched: forms.touched,
	};
}
