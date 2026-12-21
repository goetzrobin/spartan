export function brnWatchOriginLoss(
	view: Window & typeof globalThis,
	document: Document,
	anchor: Element,
	lost: () => void,
): () => void {
	const observer = new view.MutationObserver(() => {
		if (!anchor.isConnected) lost();
	});
	const roots = new Set<Node>([document, anchor.getRootNode()]);
	for (const root of roots) observer.observe(root, { childList: true, subtree: true });
	return () => {
		observer.disconnect();
	};
}
