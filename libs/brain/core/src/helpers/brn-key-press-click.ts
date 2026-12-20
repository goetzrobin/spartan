export function brnClickFromKey(element: HTMLElement, source: Event): void {
	const click = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true });
	element.dispatchEvent(Object.assign(click, { brnKeySource: source }));
}

export function brnPressCause(event: Event): Event {
	return 'brnKeySource' in event && event.brnKeySource instanceof Event ? event.brnKeySource : event;
}
