export interface BrnVirtualAnchor {
	getBoundingClientRect(): DOMRect;
	readonly contextElement?: Element;
}

export type BrnAnchor = HTMLElement | BrnVirtualAnchor;

export function brnAnchorElement(anchor: BrnAnchor, fallback: Element): Element {
	return anchor instanceof Element ? anchor : (anchor.contextElement ?? fallback);
}

export function brnAnchorGone(anchor: BrnAnchor): boolean {
	return anchor instanceof Element && !anchor.isConnected;
}

export function brnPointAnchor(x: number, y: number, size = 0, contextElement?: Element): BrnVirtualAnchor {
	const getBoundingClientRect = () => DOMRect.fromRect({ x, y, width: size, height: size });
	return contextElement === undefined ? { getBoundingClientRect } : { getBoundingClientRect, contextElement };
}
