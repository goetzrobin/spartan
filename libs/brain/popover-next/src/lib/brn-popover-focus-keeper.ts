function lost(active: Element | null): boolean {
	if (active === null || active === active.ownerDocument.body) return true;
	return active instanceof HTMLElement && !active.checkVisibility();
}

export function brnRefocusIfLost(popup: HTMLElement, isOpen: () => boolean): void {
	if (isOpen() && lost(popup.ownerDocument.activeElement)) popup.focus({ preventScroll: true });
}

export function brnKeepFocusInside(
	popup: HTMLElement,
	isOpen: () => boolean,
	holdsFocus: () => boolean,
	recheckNextFrame: () => void,
): () => void {
	const document = popup.ownerDocument;
	let holding = false;
	let last: HTMLElement | null = null;
	let waiting = false;
	const track = () => {
		let active = document.activeElement;
		holding = popup.contains(active);
		while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
		if (holding && active instanceof HTMLElement) last = active;
	};
	const recover = () => {
		if (!holding || !isOpen() || !lost(document.activeElement)) return;
		popup.focus({ preventScroll: true });
		recheckNextFrame();
	};
	const pressEnded = () => {
		stopWaiting();
		setTimeout(() => {
			if (!popup.isConnected || !isOpen() || !holdsFocus() || !lost(document.activeElement)) return;
			(last?.isConnected ? last : popup).focus({ preventScroll: true });
		});
	};
	const stopWaiting = () => {
		waiting = false;
		document.removeEventListener('pointerup', pressEnded, true);
		document.removeEventListener('pointercancel', pressEnded, true);
	};
	const focusLeft = (event: FocusEvent) => {
		if (waiting || event.relatedTarget !== null) return;
		waiting = true;
		document.addEventListener('pointerup', pressEnded, true);
		document.addEventListener('pointercancel', pressEnded, true);
	};
	const observer = new MutationObserver(recover);
	observer.observe(popup, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: ['style', 'class', 'hidden'],
	});
	popup.addEventListener('focusin', track);
	popup.addEventListener('focusout', focusLeft);
	document.addEventListener('focusin', track);
	return () => {
		observer.disconnect();
		popup.removeEventListener('focusin', track);
		popup.removeEventListener('focusout', focusLeft);
		document.removeEventListener('focusin', track);
		stopWaiting();
	};
}
