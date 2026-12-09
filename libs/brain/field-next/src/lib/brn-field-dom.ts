import type { BrnFieldControlHandle, BrnFieldValidatable } from './brn-field-token';
import type { BrnFieldNative, BrnFieldValidityFlags } from './model/brn-field-model';
import { BRN_FIELD_NO_NATIVE, BRN_FIELD_VALIDITY_KEYS } from './model/brn-field-validity';

const DISABLED = ':disabled';
const FORM_ATTRIBUTE = 'form';
const INPUT_TAG = 'INPUT';
const LABEL_INTERACTIVE = 'button,input,select,textarea';

export function brnFieldEligible(input: BrnFieldValidatable, form: HTMLFormElement | null): boolean {
	if (input.matches(DISABLED)) return false;
	if (form === null || input.form === form) return true;
	return input.form === null && !input.hasAttribute(FORM_ATTRIBUTE);
}

export function brnFieldRepresentative(
	inputs: readonly BrnFieldValidatable[],
	form: HTMLFormElement | null,
): BrnFieldValidatable | null {
	const eligible = inputs.filter((input) => brnFieldEligible(input, form));
	return eligible.find((input) => !input.validity.valid) ?? eligible[0] ?? null;
}

function flagsOf(validity: ValidityState): BrnFieldValidityFlags {
	return Object.fromEntries(
		BRN_FIELD_VALIDITY_KEYS.map((key) => [key, validity[key]]),
	) as unknown as BrnFieldValidityFlags;
}

export function brnFieldReadNative(handle: BrnFieldControlHandle | null): BrnFieldNative {
	const input = handle?.validatable() ?? null;
	if (input === null) return BRN_FIELD_NO_NATIVE;
	if (!input.willValidate) return { ...BRN_FIELD_NO_NATIVE, message: input.validationMessage };
	return { present: true, flags: flagsOf(input.validity), message: input.validationMessage };
}

export function brnFieldSetCustomValidity(handle: BrnFieldControlHandle | null, message: string): void {
	handle?.validatable()?.setCustomValidity(message);
}

export function brnFieldRestoreCustomValidity(
	handle: BrnFieldControlHandle | null,
	message: string,
	displaced: string,
): void {
	const input = handle?.validatable() ?? null;
	if (input === null) return;
	if (!input.willValidate || input.validationMessage === message) input.setCustomValidity(displaced);
}

export function brnFieldFocusInvalid(target: HTMLElement): void {
	target.focus();
	if (target.tagName === INPUT_TAG && target instanceof HTMLInputElement) target.select();
}

export function brnFieldComesBefore(element: Node, reference: Node): boolean {
	const position = element.compareDocumentPosition(reference);
	const connected = (position & Node.DOCUMENT_POSITION_DISCONNECTED) === 0;
	return connected && (position & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

export function brnFieldLabelInteractive(event: Event): boolean {
	return event.target instanceof Element && event.target.closest(LABEL_INTERACTIVE) !== null;
}

export function brnFieldControlById(label: Element, id: string): HTMLElement | null {
	const root = label.getRootNode();
	const found = root instanceof ShadowRoot || root instanceof Document ? root.getElementById(id) : null;
	return found ?? label.ownerDocument.getElementById(id);
}
