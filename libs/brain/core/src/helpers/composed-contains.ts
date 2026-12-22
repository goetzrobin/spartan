export function brnComposedContains(outer: Element, inner: Element): boolean {
	if (outer.contains(inner)) return true;
	const root = inner.getRootNode();
	return root instanceof ShadowRoot && brnComposedContains(outer, root.host);
}
