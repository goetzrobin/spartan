import { type BrnOrientation, brnMs, brnPx } from '@spartan-ng/brain/core';
import type {
	BrnDrawerLayout,
	BrnDrawerPointerSample,
	BrnDrawerSwipeDirection,
	BrnDrawerSwipeSource,
} from './model/brn-drawer-model';

export const BRN_DRAWER_SWIPE_IGNORE_ATTRIBUTE = 'data-brn-swipe-ignore';
export const BRN_DRAWER_CONTENT_ATTRIBUTE = 'data-drawer-content';

const SWIPE_IGNORE = `[${BRN_DRAWER_SWIPE_IGNORE_ATTRIBUTE}]`;
const POINTER_IGNORE = `${SWIPE_IGNORE},[${BRN_DRAWER_CONTENT_ATTRIBUTE}]`;
const INTERACTIVE = 'button,a,input,select,textarea,label,[role="button"]';

export function brnDrawerPointerSource(event: PointerEvent): BrnDrawerSwipeSource {
	return { kind: 'pointer', pointerId: event.pointerId };
}

export function brnDrawerTouchSource(touch: Touch): BrnDrawerSwipeSource {
	return { kind: 'touch', touchId: touch.identifier };
}

export function brnDrawerPointerSample(event: PointerEvent): BrnDrawerPointerSample {
	return {
		clientX: brnPx(event.clientX),
		clientY: brnPx(event.clientY),
		time: brnMs(event.timeStamp),
	};
}

export function brnDrawerTouchSample(touch: Touch, event: TouchEvent): BrnDrawerPointerSample {
	return {
		clientX: brnPx(touch.clientX),
		clientY: brnPx(touch.clientY),
		time: brnMs(event.timeStamp),
	};
}

function axisOf(direction: BrnDrawerSwipeDirection): BrnOrientation {
	return direction === 'left' || direction === 'right' ? 'horizontal' : 'vertical';
}

function scrolls(element: HTMLElement, axis: BrnOrientation): boolean {
	const style = getComputedStyle(element);
	const overflow = axis === 'vertical' ? style.overflowY : style.overflowX;
	if (overflow !== 'auto' && overflow !== 'scroll') return false;
	return axis === 'vertical' ? element.scrollHeight > element.clientHeight : element.scrollWidth > element.clientWidth;
}

function scrollableAncestor(target: Element | null, root: HTMLElement, axis: BrnOrientation): HTMLElement | null {
	if (target === null || target === root || !root.contains(target)) return null;
	if (target instanceof HTMLElement && scrolls(target, axis)) return target;
	return scrollableAncestor(target.parentElement, root, axis);
}

function atSwipeStartEdge(scroller: HTMLElement, direction: BrnDrawerSwipeDirection): boolean {
	switch (direction) {
		case 'down': {
			return scroller.scrollTop <= 0;
		}
		case 'up': {
			return scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight;
		}
		case 'right': {
			return scroller.scrollLeft <= 0;
		}
		case 'left': {
			return scroller.scrollLeft >= scroller.scrollWidth - scroller.clientWidth;
		}
	}
}

function elementAt(popup: HTMLElement, x: number, y: number): Element | null {
	const root = popup.getRootNode();
	return root instanceof Document || root instanceof ShadowRoot ? root.elementFromPoint(x, y) : null;
}

export function brnDrawerPointerStartsSwipe(
	event: PointerEvent,
	popup: HTMLElement,
	direction: BrnDrawerSwipeDirection,
): boolean {
	if (event.pointerType === 'mouse' && event.button !== 0) return false;
	const target = elementAt(popup, event.clientX, event.clientY);
	if (target === null || !popup.contains(target)) return false;
	if (target.closest(POINTER_IGNORE) !== null || target.closest(INTERACTIVE) !== null) return false;
	return scrollableAncestor(target, popup, axisOf(direction)) === null;
}

function selectsText(popup: HTMLElement): boolean {
	const active = popup.ownerDocument.activeElement;
	if (
		(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) &&
		popup.contains(active) &&
		active.selectionStart !== null &&
		active.selectionEnd !== null &&
		active.selectionStart < active.selectionEnd
	) {
		return true;
	}
	const selection = popup.ownerDocument.getSelection();
	if (selection === null || selection.isCollapsed) return false;
	return (
		selection.containsNode(popup, true) || popup.contains(selection.anchorNode) || popup.contains(selection.focusNode)
	);
}

export function brnDrawerTouchStartsSwipe(
	event: TouchEvent,
	touch: Touch,
	popup: HTMLElement,
	direction: BrnDrawerSwipeDirection,
): boolean {
	const ranged = event.composedPath().some((node) => node instanceof HTMLInputElement && node.type === 'range');
	if (ranged) return false;
	const target = elementAt(popup, touch.clientX, touch.clientY);
	if (target === null || !popup.contains(target) || target.closest(SWIPE_IGNORE) !== null) return false;
	if (selectsText(popup)) return false;
	const scroller = scrollableAncestor(target, popup, axisOf(direction));
	return scroller === null || atSwipeStartEdge(scroller, direction);
}

export function brnDrawerClearsSelection(popup: HTMLElement): void {
	const selection = popup.ownerDocument.getSelection();
	if (selection === null || selection.isCollapsed) return;
	if (popup.contains(selection.anchorNode) || popup.contains(selection.focusNode)) selection.removeAllRanges();
}

export function brnDrawerMeasured(popup: HTMLElement, viewport: HTMLElement | null): BrnDrawerLayout {
	const html = popup.ownerDocument.documentElement;
	const fontSize = Number.parseFloat(getComputedStyle(html).fontSize);
	return {
		popupHeight: brnPx(popup.offsetHeight),
		popupWidth: brnPx(popup.offsetWidth),
		viewportHeight: brnPx(viewport === null ? html.clientHeight : viewport.offsetHeight),
		rootFontSize: brnPx(Number.isFinite(fontSize) ? fontSize : 16),
	};
}

export function brnDrawerRegisterSwipeProperties(): void {
	if (typeof CSS === 'undefined' || !('registerProperty' in CSS)) return;
	const properties: readonly (readonly [string, string, string])[] = [
		['--drawer-swipe-movement-x', '<length>', '0px'],
		['--drawer-swipe-movement-y', '<length>', '0px'],
		['--drawer-snap-point-offset', '<length>', '0px'],
		['--drawer-swipe-progress', '<number>', '0'],
		['--drawer-swipe-strength', '<number>', '1'],
	];
	for (const [name, syntax, initialValue] of properties) {
		try {
			CSS.registerProperty({ name, syntax, inherits: false, initialValue });
		} catch (error) {
			if (!(error instanceof DOMException)) throw error;
		}
	}
}

export function brnDrawerReleaseClick(event: MouseEvent): boolean {
	const pointerType = 'pointerType' in event && typeof event.pointerType === 'string' ? event.pointerType : '';
	const virtual = (pointerType === '' && event.isTrusted) || (event.detail === 0 && pointerType === '');
	return event.detail !== 0 && !virtual;
}

export function brnDrawerCapturePointer(element: HTMLElement, pointerId: number): void {
	try {
		element.setPointerCapture(pointerId);
	} catch (error) {
		if (!(error instanceof DOMException)) throw error;
	}
}
