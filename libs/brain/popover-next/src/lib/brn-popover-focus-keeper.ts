function lost(active: Element | null): boolean {
	if (active === null || active === active.ownerDocument.body) return true;
	return active instanceof HTMLElement && !active.checkVisibility();
}

export function brnKeepFocusInside(popup: HTMLElement, isOpen: () => boolean): () => void {
	const document = popup.ownerDocument;
	let holding = false;
	const track = () => {
		holding = popup.contains(document.activeElement);
	};
	const recover = () => {
		if (!holding || !isOpen() || !lost(document.activeElement)) return;
		popup.focus({ preventScroll: true });
	};
	const observer = new MutationObserver(recover);
	observer.observe(popup, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: ['style', 'class', 'hidden'],
	});
	popup.addEventListener('focusin', track);
	document.addEventListener('focusin', track);
	return () => {
		observer.disconnect();
		popup.removeEventListener('focusin', track);
		document.removeEventListener('focusin', track);
	};
}
