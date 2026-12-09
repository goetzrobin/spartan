const CURRENT_PAGE = '[aria-current="page"]';
const FOCUSABLE = 'a[href], button, [tabindex]';
const NATIVE_LINK = 'a[href]';
const UNAVAILABLE = ':disabled, [aria-disabled="true"], [tabindex="-1"]';

function available(element: Element): element is HTMLElement {
	return element instanceof HTMLElement && element.isConnected && !element.matches(UNAVAILABLE);
}

function focusLost(host: HTMLElement, target: Element): boolean {
	if (available(target)) return false;
	const root = host.getRootNode() as Document | ShadowRoot;
	const active = root.activeElement;
	return active === null || active === target || active === host.ownerDocument.body;
}

export function brnPaginationFocusStaysInside(host: HTMLElement, event: FocusEvent): boolean {
	return event.composedPath().includes(host);
}

export function brnPaginationKeepFocus(host: HTMLElement, target: Element): void {
	if (!focusLost(host, target)) return;
	const current = host.querySelector(CURRENT_PAGE);
	const next =
		current !== null && available(current) ? current : Array.from(host.querySelectorAll(FOCUSABLE)).find(available);
	next?.focus();
}

export function brnPaginationNativeLink(host: HTMLElement): boolean {
	return host.matches(NATIVE_LINK);
}
