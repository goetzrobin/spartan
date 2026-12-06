/**
 * Moves focus back to `element` if focus was lost (`body`, null or disconnected) while the
 * overlay closed. Focus that moved elsewhere on purpose is left alone.
 */
export function restoreLostFocus(document: Document, element: Element | null): void {
	const HTMLElementCtor = document.defaultView?.HTMLElement;
	if (!HTMLElementCtor || !(element instanceof HTMLElementCtor) || element === document.body || !element.isConnected) {
		return;
	}

	const activeElement = document.activeElement;
	const focusWasLost = activeElement === document.body || !activeElement?.isConnected;

	if (focusWasLost) element.focus({ preventScroll: true });
}
