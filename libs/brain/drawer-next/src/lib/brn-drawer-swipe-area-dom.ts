import type { BrnOrientation } from '@spartan-ng/brain/core';
import {
	BRN_DRAWER_INTERACTIVE,
	brnDrawerAtSwipeEdge,
	brnDrawerAxisOf,
	brnDrawerCrossMarker,
	brnDrawerElementAt,
	brnDrawerPageScroller,
	brnDrawerScrolls,
} from './brn-drawer-dom';
import type { BrnDrawerSwipeDirection } from './model/brn-drawer-model';

interface ScreenPoint {
	readonly clientX: number;
	readonly clientY: number;
}

function parentAcrossRoots(node: Node): Node | null {
	if (node instanceof ShadowRoot) return node.host;
	return (node instanceof Element ? node.assignedSlot : null) ?? node.parentNode;
}

function closestAcrossRoots(node: Node | null, selector: string): Element | null {
	if (node === null) return null;
	if (node instanceof Element && node.matches(selector)) return node;
	return closestAcrossRoots(parentAcrossRoots(node), selector);
}

function touchedElement(event: Event, point: ScreenPoint, area: HTMLElement): Element | null {
	const target = event.composedPath().find((node) => node instanceof Element) ?? null;
	return brnDrawerElementAt(area, point.clientX, point.clientY) ?? target;
}

function scrollerOf(event: TouchEvent, axis: BrnOrientation): HTMLElement | null {
	const path = event.composedPath().filter((node) => node instanceof Element);
	const page = path.findIndex(brnDrawerPageScroller);
	const inside = page < 0 ? path : path.slice(0, page);
	return inside.filter((node) => node instanceof HTMLElement).find((node) => brnDrawerScrolls(node, axis)) ?? null;
}

export interface BrnDrawerSwipeAreaScroller {
	readonly overflowing: boolean;
	readonly atScrollEdge: boolean;
}

export function brnDrawerSwipeAreaScroller(
	event: TouchEvent,
	direction: BrnDrawerSwipeDirection,
): BrnDrawerSwipeAreaScroller {
	const scroller = scrollerOf(event, brnDrawerAxisOf(direction));
	return {
		overflowing: scroller !== null,
		atScrollEdge: scroller === null || brnDrawerAtSwipeEdge(scroller, direction),
	};
}

export function brnDrawerSwipeAreaCrossTarget(
	event: TouchEvent,
	touch: Touch,
	area: HTMLElement,
	direction: BrnDrawerSwipeDirection,
): boolean {
	const axis = brnDrawerAxisOf(direction);
	return (
		scrollerOf(event, axis === 'vertical' ? 'horizontal' : 'vertical') !== null ||
		closestAcrossRoots(touchedElement(event, touch, area), brnDrawerCrossMarker(axis)) !== null
	);
}

export function brnDrawerSwipeAreaStarts(event: Event, point: ScreenPoint, area: HTMLElement): boolean {
	if (event.defaultPrevented) return false;
	return closestAcrossRoots(touchedElement(event, point, area), BRN_DRAWER_INTERACTIVE) === null;
}
