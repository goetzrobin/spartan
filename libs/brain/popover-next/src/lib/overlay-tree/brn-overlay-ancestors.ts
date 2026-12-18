import { brnOverlayContains } from './brn-overlay-press';
import type { BrnOverlayRegistration } from './brn-overlay-registration';

function opensFrom(parent: BrnOverlayRegistration, child: BrnOverlayRegistration): boolean {
	const popup = parent.popup?.() ?? null;
	return popup !== null && child.elements().some((element) => popup.contains(element));
}

function ancestorsOf(overlays: readonly BrnOverlayRegistration[], index: number): BrnOverlayRegistration[] {
	const own = overlays[index];
	if (own === undefined) return [];
	return overlays
		.slice(0, index)
		.reduceRight<BrnOverlayRegistration[]>(
			(chain, candidate) => (opensFrom(candidate, chain.at(-1) ?? own) ? [...chain, candidate] : chain),
			[],
		);
}

function composedAncestors(node: EventTarget | null): Element[] {
	if (!(node instanceof Element)) return [];
	const parent = node.parentElement ?? (node.parentNode instanceof ShadowRoot ? node.parentNode.host : null);
	return [node, ...composedAncestors(parent)];
}

function focusedOnAncestor(ancestors: readonly BrnOverlayRegistration[], focused: Element | undefined): boolean {
	if (focused === undefined) return false;
	return ancestors.some((ancestor) => ancestor.popup?.() === focused || ancestor.elements().includes(focused));
}

function enteredAncestorFromOutside(
	overlays: readonly BrnOverlayRegistration[],
	index: number,
	ancestors: readonly BrnOverlayRegistration[],
	path: readonly Element[],
	from: EventTarget | null,
): boolean {
	const left = composedAncestors(from);
	if (left.length === 0 || overlays.slice(index).some((member) => brnOverlayContains(member, left))) return false;
	return ancestors.some((ancestor) => {
		const popup = ancestor.popup?.() ?? null;
		return popup !== null && path.includes(popup);
	});
}

export function brnFocusMovedWithinAncestors(
	overlays: readonly BrnOverlayRegistration[],
	index: number,
	path: readonly Element[],
	from: EventTarget | null,
): boolean {
	const ancestors = ancestorsOf(overlays, index);
	return focusedOnAncestor(ancestors, path[0]) || enteredAncestorFromOutside(overlays, index, ancestors, path, from);
}
