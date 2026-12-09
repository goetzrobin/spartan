const NATIVE_INPUT = 'input[type="checkbox"]';
const SUBMIT = 'submit';

export function brnCheckboxInput(host: HTMLElement): HTMLInputElement | null {
	return host.querySelector<HTMLInputElement>(NATIVE_INPUT);
}

export function brnCheckboxForm(host: HTMLElement): HTMLFormElement | null {
	return brnCheckboxInput(host)?.form ?? null;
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
