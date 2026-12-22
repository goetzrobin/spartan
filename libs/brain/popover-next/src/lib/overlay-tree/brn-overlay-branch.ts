import type { BrnOverlayRegistration } from './brn-overlay-registration';

export function brnWithinBranch(overlays: readonly BrnOverlayRegistration[], popup: Element, node: Node): boolean {
	if (popup.contains(node)) return true;
	const start = overlays.findIndex((overlay) => overlay.popup?.() === popup);
	if (start === -1) return false;
	const branch: Element[] = [popup];
	for (const overlay of overlays.slice(start + 1)) {
		const elements = overlay.elements();
		if (!elements.some((element) => branch.some((member) => member.contains(element)))) continue;
		if (elements.some((element) => element.contains(node)) || overlay.backdrop?.()?.contains(node) === true)
			return true;
		const own = overlay.popup?.() ?? null;
		if (own !== null) branch.push(own);
	}
	return false;
}
