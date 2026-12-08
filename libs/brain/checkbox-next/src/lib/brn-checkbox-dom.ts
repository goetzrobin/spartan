const NATIVE_INPUT = 'input[type="checkbox"]';
const SUBMIT = 'submit';
const DISPLAY_ATTRIBUTES = ['data-checked', 'data-unchecked', 'data-indeterminate'];

export function brnCheckboxForm(host: HTMLElement): HTMLFormElement | null {
	return host.querySelector<HTMLInputElement>(NATIVE_INPUT)?.form ?? null;
}

export function brnDefaultSubmitter(form: HTMLFormElement | null): HTMLButtonElement | HTMLInputElement | null {
	if (form === null) return null;
	for (const control of Array.from(form.elements)) {
		if ((control instanceof HTMLButtonElement || control instanceof HTMLInputElement) && control.type === SUBMIT) {
			return control;
		}
	}
	return null;
}

export function brnSubmitCheckboxForm(host: HTMLElement): void {
	brnDefaultSubmitter(brnCheckboxForm(host))?.click();
}

export function brnWatchCheckboxDisplay(host: HTMLElement, changed: () => void): () => void {
	if (typeof MutationObserver === 'undefined') return () => undefined;
	const observer = new MutationObserver(changed);
	observer.observe(host, { attributes: true, attributeFilter: DISPLAY_ATTRIBUTES });
	return () => {
		observer.disconnect();
	};
}
