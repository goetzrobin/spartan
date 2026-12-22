export function brnAutocompleteSubmitForm(form: HTMLFormElement | null): void {
	if (form !== null && typeof form.requestSubmit === 'function') form.requestSubmit();
}

export function brnAutocompleteFormBeside(host: HTMLElement, formId: string | undefined): HTMLFormElement | null {
	if (formId === undefined) return host.parentElement?.closest('form') ?? null;
	const form = host.ownerDocument.getElementById(formId);
	return form instanceof HTMLFormElement ? form : null;
}
