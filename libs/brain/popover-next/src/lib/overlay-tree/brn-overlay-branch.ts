import type { BrnNestedId } from '../model/brn-popover-leaving-model';
import type { BrnOverlayRegistration } from './brn-overlay-registration';

interface BrnOpenWithin {
	readonly overlays: readonly BrnOverlayRegistration[];
	readonly branch: readonly Element[];
}

function areaOf(overlay: BrnOverlayRegistration): Element | null {
	return overlay.popup?.() ?? overlay.nesting?.().area() ?? null;
}

function openWithin(overlays: readonly BrnOverlayRegistration[], area: Element): BrnOpenWithin {
	const start = overlays.findIndex((overlay) => areaOf(overlay) === area);
	if (start === -1) return { overlays: [], branch: [area] };
	const branch: Element[] = [area];
	const within = overlays.slice(start + 1).filter((overlay) => {
		if (!overlay.elements().some((element) => branch.some((member) => member.contains(element)))) return false;
		const own = areaOf(overlay);
		if (own !== null) branch.push(own);
		return true;
	});
	return { overlays: within, branch };
}

export function brnWithinBranch(overlays: readonly BrnOverlayRegistration[], area: Element, node: Node): boolean {
	if (area.contains(node)) return true;
	return openWithin(overlays, area).overlays.some(
		(overlay) =>
			overlay.elements().some((element) => element.contains(node)) || overlay.backdrop?.()?.contains(node) === true,
	);
}

export function brnHeldWithin(overlays: readonly BrnOverlayRegistration[], area: Element): readonly BrnNestedId[] {
	const within = openWithin(overlays, area);
	return within.overlays.flatMap((overlay) => {
		const nesting = overlay.nesting?.();
		const inline = (overlay.popup?.() ?? null) === null;
		if (inline || nesting?.outerWaits() !== true) return [];
		const opener = overlay.opener();
		return within.branch.some((member) => member.contains(opener)) ? [nesting.id] : [];
	});
}

export function brnTellNestedClosed(open: readonly BrnOverlayRegistration[], left: BrnOverlayRegistration): void {
	const closed = left.nesting?.();
	if (closed === undefined) return;
	const waiting = open.flatMap((outer) => outer.nesting?.() ?? []).filter((outer) => outer.waitsFor(closed.id));
	for (const outer of waiting.reverse()) outer.onNestedClosed(closed.id, closed.closedBy());
}
