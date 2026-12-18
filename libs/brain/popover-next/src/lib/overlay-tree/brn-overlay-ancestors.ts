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

export function brnFocusedOnAncestor(
	overlays: readonly BrnOverlayRegistration[],
	index: number,
	focused: Element | undefined,
): boolean {
	if (focused === undefined) return false;
	return ancestorsOf(overlays, index).some(
		(ancestor) => ancestor.popup?.() === focused || ancestor.elements().includes(focused),
	);
}
