import {
	brnDrawerAxisOf,
	brnDrawerCrossMarker,
	brnDrawerElementAt,
	brnDrawerPageScroller,
	brnDrawerScrolls,
} from './brn-drawer-dom';
import type { BrnDrawerSwipeDirection } from './model/brn-drawer-model';

function closestAcrossRoots(element: Element | null, selector: string): Element | null {
	if (element === null) return null;
	const found = element.closest(selector);
	if (found !== null) return found;
	const root = element.getRootNode();
	return root instanceof ShadowRoot ? closestAcrossRoots(root.host, selector) : null;
}

export function brnDrawerSwipeAreaCrossTarget(
	event: TouchEvent,
	touch: Touch,
	area: HTMLElement,
	direction: BrnDrawerSwipeDirection,
): boolean {
	const axis = brnDrawerAxisOf(direction);
	const cross = axis === 'vertical' ? 'horizontal' : 'vertical';
	const path = event.composedPath().filter((node) => node instanceof Element);
	const outer = path.findIndex(brnDrawerPageScroller);
	const inside = outer < 0 ? path : path.slice(0, outer);
	const touched = brnDrawerElementAt(area, touch.clientX, touch.clientY) ?? path[0] ?? null;
	return (
		inside.some((element) => element instanceof HTMLElement && brnDrawerScrolls(element, cross)) ||
		closestAcrossRoots(touched, brnDrawerCrossMarker(axis)) !== null
	);
}
