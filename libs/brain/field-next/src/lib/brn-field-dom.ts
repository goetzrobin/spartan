import type { BrnFieldControlHandle, BrnFieldValidatable, BrnFieldValidatableEntry } from './brn-field-token';
import type { BrnFieldNative, BrnFieldValidityFlags } from './model/brn-field-model';
import { BRN_FIELD_NO_NATIVE } from './model/brn-field-validity';

const DISABLED = ':disabled';
const EMPTY = '';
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

export function brnFieldRepresentativeEntry(
	entries: readonly BrnFieldValidatableEntry[],
	form: HTMLFormElement | null,
): BrnFieldValidatableEntry | null {
	const input = brnFieldRepresentative(
		entries.map((entry) => entry.input),
		form,
	);
	return entries.find((entry) => entry.input === input) ?? null;
}

function targetOf(handle: BrnFieldControlHandle | null, target: string): BrnFieldValidatable | null {
	return handle?.validatables().find((entry) => entry.key === target)?.input ?? null;
}

function flagsOf(validity: ValidityState): BrnFieldValidityFlags {
	return {
		badInput: validity.badInput,
		customError: validity.customError,
		patternMismatch: validity.patternMismatch,
		rangeOverflow: validity.rangeOverflow,
		rangeUnderflow: validity.rangeUnderflow,
		stepMismatch: validity.stepMismatch,
		tooLong: validity.tooLong,
		tooShort: validity.tooShort,
		typeMismatch: validity.typeMismatch,
		valueMissing: validity.valueMissing,
	};
}

export function brnFieldReadNative(handle: BrnFieldControlHandle | null): BrnFieldNative {
	const entry = handle?.validatable() ?? null;
	if (entry === null) return BRN_FIELD_NO_NATIVE;
	const { key, input } = entry;
	if (!input.willValidate) return { ...BRN_FIELD_NO_NATIVE, message: input.validationMessage, target: key };
	return { present: true, flags: flagsOf(input.validity), message: input.validationMessage, target: key };
}

export function brnFieldSetCustomValidity(handle: BrnFieldControlHandle | null, target: string, message: string): void {
	targetOf(handle, target)?.setCustomValidity(message);
}

export interface BrnFieldCustomValidityRead {
	readonly present: boolean;
	readonly message: string;
}

export function brnFieldInspectCustomValidity(
	handle: BrnFieldControlHandle | null,
	target: string,
): BrnFieldCustomValidityRead {
	const input = targetOf(handle, target);
	return input === null
		? { present: false, message: EMPTY }
		: { present: input.willValidate, message: input.validationMessage };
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
