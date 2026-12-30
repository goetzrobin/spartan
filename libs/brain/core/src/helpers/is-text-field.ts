const NON_TEXT_INPUTS = ['button', 'checkbox', 'image', 'radio', 'reset', 'submit'];

/** Whether the element needs the keys pressed in it: a field one types in, or a native select. */
export function brnIsTextField(target: EventTarget | null): boolean {
	if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
	if (target instanceof HTMLInputElement) return !NON_TEXT_INPUTS.includes(target.type);
	return target instanceof HTMLElement && target.isContentEditable;
}
