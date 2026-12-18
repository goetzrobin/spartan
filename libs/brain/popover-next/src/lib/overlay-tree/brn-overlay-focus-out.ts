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

function holds(family: readonly BrnOverlayRegistration[], nodes: readonly Element[]): boolean {
	return family.some((member) => brnOverlayContains(member, nodes));
}

function hostedIn(family: readonly BrnOverlayRegistration[], host: Element | undefined): boolean {
	if (host === undefined) return false;
	return family.some((member) =>
		member.elements().some((element) => !host.contains(element) && composedAncestors(element).includes(host)),
	);
}

export function brnFocusLeft(
	overlays: readonly BrnOverlayRegistration[],
	path: readonly Element[],
	from: EventTarget | null,
): BrnOverlayRegistration[] {
	const left = composedAncestors(from);
	return overlays.filter((_, index) => {
		const family = overlays.slice(index);
		if (!(holds(family, left) || hostedIn(family, left[0])) || holds(family, path)) return false;
		return !focusedOnAncestor(ancestorsOf(overlays, index), path[0]);
	});
}
