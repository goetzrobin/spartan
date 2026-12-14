export function brnFocusStaysInside(host: HTMLElement, event: FocusEvent): boolean {
	return event.relatedTarget instanceof Node && host.contains(event.relatedTarget);
}
