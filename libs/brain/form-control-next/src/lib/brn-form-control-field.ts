import { HostAttributeToken } from '@angular/core';
import {
	type BrnFieldFormsFacts,
	brnFieldRepresentative,
	brnFieldRepresentativeEntry,
	type BrnFieldValidatableEntry,
} from '@spartan-ng/brain/field-next';
import type { BrnFormControlFieldState, BrnFormControlMemberInput } from './brn-form-control-token';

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
	const inputs = Array.from(host.querySelectorAll<HTMLInputElement>(NATIVE_INPUT));
	const invalid = brnFieldRepresentative(inputs, host.closest(FORM));
	const near = invalid !== null && !invalid.validity.valid ? nearestFocusable(invalid, host) : null;
	return near ?? host.querySelector<HTMLElement>(FOCUSABLE);
}

export function brnFormControlMemberEntries(
	members: readonly BrnFormControlMemberInput[],
): readonly BrnFieldValidatableEntry[] {
	return members.map(({ key, input }) => ({ key, input }));
}

export function brnFormControlHostEntries(host: HTMLElement): readonly BrnFieldValidatableEntry[] {
	return Array.from(host.querySelectorAll<HTMLInputElement>(NATIVE_INPUT)).map((input, index) => ({
		key: String(index),
		input,
	}));
}

export function brnFormControlFormOf(host: HTMLElement, form: HTMLFormElement | null): HTMLFormElement | null {
	return form ?? host.closest(FORM);
}

export function brnFormControlMemberTarget(
	members: readonly BrnFormControlMemberInput[],
	form: HTMLFormElement | null,
): HTMLElement | null {
	const entry = brnFieldRepresentativeEntry(brnFormControlMemberEntries(members), form);
	return members.find((member) => member.key === entry?.key)?.target ?? null;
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
