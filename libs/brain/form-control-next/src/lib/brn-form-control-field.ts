import {
	type BrnFieldFormsFacts,
	brnFieldRepresentative,
	type BrnFieldValidatable,
} from '@spartan-ng/brain/field-next';
import type { BrnFormControlFieldState } from './brn-form-control-token';

const FOCUSABLE = 'button,[role],[tabindex]:not([tabindex="-1"])';
const NATIVE_INPUT = 'input';
const FORM = 'form';

export function brnFormControlFocusTarget(host: HTMLElement): HTMLElement {
	return host.matches(FOCUSABLE) ? host : (host.querySelector<HTMLElement>(FOCUSABLE) ?? host);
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
