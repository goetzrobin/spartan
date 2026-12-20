const NON_TEXT_INPUTS = ['button', 'checkbox', 'radio', 'reset', 'submit'];

export function brnQuestionnairePlace(siblings: readonly HTMLElement[], element: HTMLElement): number {
	if (!element.isConnected) return siblings.length;
	return siblings.filter(
		(sibling) =>
			sibling !== element && (sibling.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
	).length;
}

export function brnQuestionnaireTextEntry(target: EventTarget | null): boolean {
	if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
	if (target instanceof HTMLInputElement) return !NON_TEXT_INPUTS.includes(target.type);
	return target instanceof HTMLElement && target.isContentEditable;
}

export function brnQuestionnaireRadio(target: EventTarget | null): boolean {
	return target instanceof HTMLInputElement && target.type === 'radio';
}

export function brnQuestionnaireNativeValid(element: HTMLInputElement): boolean {
	return !element.willValidate || element.validity.valid;
}
