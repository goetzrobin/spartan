function wholeTextSelected({ value, selectionStart, selectionEnd }: HTMLInputElement): boolean {
	return value !== '' && selectionStart === 0 && selectionEnd === value.length;
}

function activeInItsRoot(field: HTMLInputElement): boolean {
	const root = field.getRootNode();
	return (root instanceof Document || root instanceof ShadowRoot) && root.activeElement === field;
}

export function brnReplaceSelectedText(field: HTMLInputElement, text: string): void {
	if (field.value === text || !wholeTextSelected(field) || !activeInItsRoot(field)) return;
	field.value = text;
	field.setSelectionRange(0, text.length);
}
