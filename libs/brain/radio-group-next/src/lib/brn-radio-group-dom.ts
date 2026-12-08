const ARROW_KEY_PREFIX = 'Arrow';

export function brnRadioFocusStaysInside(host: HTMLElement, event: FocusEvent): boolean {
	return event.relatedTarget instanceof Node && host.contains(event.relatedTarget);
}

export function brnRadioIsArrowKey(event: KeyboardEvent): boolean {
	return event.key.startsWith(ARROW_KEY_PREFIX);
}

export function brnRadioHoldsFocus(element: HTMLElement): boolean {
	return element.ownerDocument.activeElement === element;
}
