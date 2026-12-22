function wholeTextSelected({ value, selectionStart, selectionEnd }: HTMLInputElement): boolean {
	return value !== '' && selectionStart === 0 && selectionEnd === value.length;
}

export function brnReplaceSelectedText(field: HTMLInputElement, text: string): void {
	if (field.value === text || !wholeTextSelected(field) || !field.matches(':focus')) return;
	field.value = text;
	field.setSelectionRange(0, text.length);
}
