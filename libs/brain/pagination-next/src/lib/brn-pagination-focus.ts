import type { BrnPaginationControlHandle } from './brn-pagination-token';

const NATIVE_LINK = 'a[href]';

export function brnPaginationFocusStaysInside(host: HTMLElement, event: FocusEvent): boolean {
	return event.composedPath().includes(host);
}

export function brnPaginationFocusIdle(host: HTMLElement, target: BrnPaginationControlHandle): boolean {
	const root = host.getRootNode() as Document | ShadowRoot;
	const active = root.activeElement;
	return active === null || active === target.element || active === host.ownerDocument.body;
}

export function brnPaginationControlsInOrder(
	controls: readonly BrnPaginationControlHandle[],
): readonly BrnPaginationControlHandle[] {
	return [...controls].sort((a, b) =>
		a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
	);
}

export function brnPaginationFocusControl(control: BrnPaginationControlHandle | null): void {
	control?.element.focus();
}

export function brnPaginationNativeLink(host: HTMLElement): boolean {
	return host.matches(NATIVE_LINK);
}
