export class BrnKeyPressClick extends MouseEvent {
	constructor(public readonly source: Event) {
		super('click', { bubbles: true, cancelable: true, composed: true });
	}
}

export function brnClickFromKey(element: HTMLElement, source: Event): void {
	element.dispatchEvent(new BrnKeyPressClick(source));
}

export function brnPressCause(event: Event): Event {
	return event instanceof BrnKeyPressClick ? event.source : event;
}
