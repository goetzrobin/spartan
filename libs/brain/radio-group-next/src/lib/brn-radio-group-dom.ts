const ARROW_KEY_PREFIX = 'Arrow';
const NATIVE_INPUT = 'input[type="radio"]';

export function brnRadioInput(host: HTMLElement): HTMLInputElement | null {
	return host.querySelector<HTMLInputElement>(NATIVE_INPUT);
}

export function brnRadioFocusStaysInside(host: HTMLElement, event: FocusEvent): boolean {
	return event.relatedTarget instanceof Node && host.contains(event.relatedTarget);
}

export function brnRadioIsArrowKey(event: KeyboardEvent): boolean {
	return event.key.startsWith(ARROW_KEY_PREFIX);
}
