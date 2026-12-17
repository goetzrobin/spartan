export function brnShadowRoots(element: Element | null): ShadowRoot[] {
	const roots: ShadowRoot[] = [];
	if (typeof ShadowRoot === 'undefined') return roots;
	for (
		let node: Node | null = element;
		node !== null;
		node = node instanceof ShadowRoot ? node.host : node.parentNode
	) {
		if (node instanceof ShadowRoot) roots.push(node);
	}
	return roots;
}

function scopesAbove(root: ShadowRoot): Node[] {
	let node = root.host.getRootNode();
	const scopes = [node];
	while (node instanceof ShadowRoot) {
		node = node.host.getRootNode();
		scopes.push(node);
	}
	return scopes;
}

export function brnStartedIn(event: Event, root: ShadowRoot): boolean {
	const scopes = scopesAbove(root);
	const scope = scopes.findIndex((node) => node === event.currentTarget);
	if (scope === -1) return false;
	const path = event.composedPath();
	if (path.includes(root)) return true;
	const hidden = [root, ...scopes.slice(0, scope)].filter(
		(node) => node instanceof ShadowRoot && node.mode === 'closed',
	);
	const outermost = hidden.at(-1);
	return outermost instanceof ShadowRoot && path[0] === outermost.host;
}
