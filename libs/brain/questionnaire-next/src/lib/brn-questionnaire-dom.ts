export function brnQuestionnairePlace(siblings: readonly HTMLElement[], element: HTMLElement): number {
	if (!element.isConnected) return siblings.length;
	return siblings.filter(
		(sibling) =>
			sibling !== element && (sibling.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
	).length;
}

export function brnQuestionnaireRadio(target: EventTarget | null): boolean {
	return target instanceof HTMLInputElement && target.type === 'radio';
}

export function brnQuestionnaireNativeValid(element: HTMLInputElement): boolean {
	return !element.willValidate || element.validity.valid;
}
