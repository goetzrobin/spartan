import type { BrnVirtualAnchor } from '@spartan-ng/brain/popover-next';

export type BrnTooltipCursorAxis = 'none' | 'x' | 'y' | 'both';

export type BrnTooltipTrackedAxis = Exclude<BrnTooltipCursorAxis, 'none'>;

export interface BrnTooltipCursorAnchor extends BrnVirtualAnchor {
	readonly contextElement: Element;
}

function rectFor(element: Element, axis: BrnTooltipTrackedAxis, x: number, y: number): DOMRect {
	const rect = element.getBoundingClientRect();
	switch (axis) {
		case 'x': {
			return new DOMRect(x, rect.y, 0, rect.height);
		}
		case 'y': {
			return new DOMRect(rect.x, y, rect.width, 0);
		}
		case 'both': {
			return new DOMRect(x, y, 0, 0);
		}
	}
}

export function brnTooltipCursorAnchor(
	element: Element,
	axis: BrnTooltipTrackedAxis,
	x: number,
	y: number,
): BrnTooltipCursorAnchor {
	return { contextElement: element, getBoundingClientRect: () => rectFor(element, axis, x, y) };
}
