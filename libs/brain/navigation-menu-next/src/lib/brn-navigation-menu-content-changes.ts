export function brnNavigationMenuContentChanges(content: HTMLElement, changed: () => void): () => void {
	if (typeof MutationObserver === 'undefined') return () => undefined;
	const observer = new MutationObserver(changed);
	observer.observe(content, {
		childList: true,
		subtree: true,
		characterData: true,
		attributes: true,
		attributeFilter: ['hidden'],
	});
	return () => {
		observer.disconnect();
	};
}
