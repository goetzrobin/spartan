import { type BrnOrientation, type BrnPointerType, brnMs, brnPx } from '@spartan-ng/brain/core';
import type {
	BrnDrawerLayout,
	BrnDrawerPointerSample,
	BrnDrawerSwipeDirection,
	BrnDrawerSwipeSource,
} from './model/brn-drawer-model';
import { brnDrawerPointerInput } from './model/brn-drawer-swipe-area-derived';
import type { BrnDrawerSwipeAreaTransformReading } from './model/brn-drawer-swipe-area-geometry';
import type { BrnDrawerTouchScroller, BrnDrawerTouchTarget } from './model/brn-drawer-touch-model';

export const BRN_DRAWER_SWIPE_IGNORE_ATTRIBUTE = 'data-brn-swipe-ignore';
export const BRN_DRAWER_CONTENT_ATTRIBUTE = 'data-drawer-content';
export const BRN_DRAWER_POPUP_OUTSIDE_VIEWPORT =
	'BrnDrawerPopup: brnDrawerPopup expected to be rendered within brnDrawerViewport. ' +
	'Without the viewport the drawer has no swipe handling and no touch scroll locking. ' +
	'Fix: wrap the `brnDrawerPopup` in an element with `brnDrawerViewport`.';

const SWIPE_IGNORE = `[${BRN_DRAWER_SWIPE_IGNORE_ATTRIBUTE}]`;
const POINTER_IGNORE = `${SWIPE_IGNORE},[${BRN_DRAWER_CONTENT_ATTRIBUTE}]`;
export const BRN_DRAWER_INTERACTIVE = 'button,a,input,select,textarea,label,[role="button"]';

export function brnDrawerPointerSource(event: PointerEvent): BrnDrawerSwipeSource {
	return { kind: 'pointer', pointerId: event.pointerId };
}

export function brnDrawerPointerType(event: PointerEvent): BrnPointerType {
	return event.pointerType === 'touch' ? 'touch' : brnDrawerPointerInput(event.pointerType);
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

export function brnDrawerAxisOf(direction: BrnDrawerSwipeDirection): BrnOrientation {
	return direction === 'left' || direction === 'right' ? 'horizontal' : 'vertical';
}

function scrollStyled(element: HTMLElement, axis: BrnOrientation): boolean {
	const style = getComputedStyle(element);
	const overflow = axis === 'vertical' ? style.overflowY : style.overflowX;
	return overflow === 'auto' || overflow === 'scroll';
}

function overflows(element: HTMLElement, axis: BrnOrientation): boolean {
	return axis === 'vertical' ? element.scrollHeight > element.clientHeight : element.scrollWidth > element.clientWidth;
}

export function brnDrawerScrolls(element: HTMLElement, axis: BrnOrientation): boolean {
	return scrollStyled(element, axis) && overflows(element, axis);
}

export function brnDrawerPageScroller(element: Element): boolean {
	return element === element.ownerDocument.body || element === element.ownerDocument.documentElement;
}

function nearestScroller(target: Element | null, matches: (element: HTMLElement) => boolean): HTMLElement | null {
	if (target === null || brnDrawerPageScroller(target)) return null;
	if (target instanceof HTMLElement && matches(target)) return target;
	return nearestScroller(target.parentElement, matches);
}

function scrollableAncestor(target: Element | null, root: HTMLElement, axis: BrnOrientation): HTMLElement | null {
	if (target === null || target === root || !root.contains(target)) return null;
	if (target instanceof HTMLElement && brnDrawerScrolls(target, axis)) return target;
	return scrollableAncestor(target.parentElement, root, axis);
}

const SCROLL_EDGE_TOLERANCE = 1;

function maxScroll(scroller: HTMLElement, axis: BrnOrientation): number {
	return axis === 'vertical'
		? Math.max(0, scroller.scrollHeight - scroller.clientHeight)
		: Math.max(0, scroller.scrollWidth - scroller.clientWidth);
}

function originOnRight(scroller: HTMLElement): boolean {
	const style = getComputedStyle(scroller);
	const reversed = style.flexDirection === 'row-reverse' && style.display.includes('flex');
	return (style.direction === 'rtl') !== reversed;
}

export function brnDrawerAtSwipeEdge(scroller: HTMLElement, direction: BrnDrawerSwipeDirection): boolean {
	switch (direction) {
		case 'down': {
			return scroller.scrollTop <= 0;
		}
		case 'up': {
			return scroller.scrollTop >= maxScroll(scroller, 'vertical');
		}
		case 'right':
		case 'left': {
			const fromRight = originOnRight(scroller);
			const offset = fromRight ? -scroller.scrollLeft : scroller.scrollLeft;
			if (direction === (fromRight ? 'left' : 'right')) return offset <= 0;
			return offset > 0 && maxScroll(scroller, 'horizontal') - Math.ceil(offset) <= SCROLL_EDGE_TOLERANCE;
		}
	}
}

export function brnDrawerElementAt(popup: HTMLElement, x: number, y: number): Element | null {
	const root = popup.getRootNode();
	return root instanceof Document || root instanceof ShadowRoot ? root.elementFromPoint(x, y) : null;
}

export function brnDrawerPointerStartsSwipe(
	event: PointerEvent,
	popup: HTMLElement,
	direction: BrnDrawerSwipeDirection,
): boolean {
	if (event.pointerType === 'mouse' && event.button !== 0) return false;
	const target = brnDrawerElementAt(popup, event.clientX, event.clientY);
	if (target === null || !popup.contains(target)) return false;
	if (target.closest(POINTER_IGNORE) !== null || target.closest(BRN_DRAWER_INTERACTIVE) !== null) return false;
	return scrollableAncestor(target, popup, brnDrawerAxisOf(direction)) === null;
}

export function brnDrawerSelectsText(popup: HTMLElement): boolean {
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

export function brnDrawerCrossMarker(axis: BrnOrientation): string {
	return `[${BRN_DRAWER_SWIPE_IGNORE_ATTRIBUTE}="${axis === 'vertical' ? 'x' : 'y'}"]`;
}

function touchIgnore(axis: BrnOrientation): string {
	return `${SWIPE_IGNORE}:not(${brnDrawerCrossMarker(axis)})`;
}

function touchScroller(target: Element, viewport: HTMLElement, axis: BrnOrientation): boolean {
	return scrollableAncestor(target, viewport, axis) !== null || brnDrawerScrolls(viewport, axis);
}

export function brnDrawerTouchTarget(
	event: TouchEvent,
	touch: Touch,
	viewport: HTMLElement,
	popup: HTMLElement,
	direction: BrnDrawerSwipeDirection,
): BrnDrawerTouchTarget {
	const ranged = event.composedPath().some((node) => node instanceof HTMLInputElement && node.type === 'range');
	const [first] = event.composedPath();
	const target = first instanceof Element ? first : viewport;
	if (ranged || !viewport.contains(target)) return { kind: 'ignored' };
	const axis = brnDrawerAxisOf(direction);
	const atPoint = brnDrawerElementAt(viewport, touch.clientX, touch.clientY);
	if (atPoint?.closest(touchIgnore(axis))) return { kind: 'ignored' };
	const cross = axis === 'vertical' ? 'horizontal' : 'vertical';
	return {
		kind: 'tracked',
		pressesPopup: brnDrawerTouchPressesPopup(touch, popup, direction),
		scroller: touchScroller(target, viewport, axis),
		crossAxisTarget: touchScroller(target, viewport, cross) || atPoint?.closest(brnDrawerCrossMarker(axis)) != null,
	};
}

export function brnDrawerTouchPressesPopup(
	touch: Touch,
	popup: HTMLElement,
	direction: BrnDrawerSwipeDirection,
): boolean {
	const target = brnDrawerElementAt(popup, touch.clientX, touch.clientY);
	if (target === null || !popup.contains(target)) return false;
	if (target.closest(touchIgnore(brnDrawerAxisOf(direction))) !== null) return false;
	return !brnDrawerSelectsText(popup);
}

export function brnDrawerTouchScroller(
	target: EventTarget | null,
	direction: BrnDrawerSwipeDirection,
): BrnDrawerTouchScroller {
	const element = target instanceof Element ? target : null;
	const axis = brnDrawerAxisOf(direction);
	const overflowing = nearestScroller(element, (candidate) => brnDrawerScrolls(candidate, axis));
	if (overflowing !== null) return { kind: 'overflowing', atSwipeEdge: brnDrawerAtSwipeEdge(overflowing, direction) };
	return nearestScroller(element, (candidate) => scrollStyled(candidate, axis)) === null
		? { kind: 'none' }
		: { kind: 'not-overflowing' };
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

export function brnDrawerAndroid(view: Window | null): boolean {
	if (view === null) return false;
	const platform = view.navigator.platform.toLowerCase();
	return platform === 'android' || view.navigator.userAgent.toLowerCase().includes('android');
}

export function brnDrawerCapturePointer(element: HTMLElement, pointerId: number): void {
	try {
		element.setPointerCapture(pointerId);
	} catch (error) {
		if (!(error instanceof DOMException)) throw error;
	}
}

const MATRIX = /matrix(3d)?\(([^)]+)\)/;

function translation(transform: string): { readonly x: number; readonly y: number } {
	const match = MATRIX.exec(transform);
	const values = (match?.[2] ?? '').split(',').map((value) => Number.parseFloat(value));
	const offset = match?.[1] === undefined ? 4 : 12;
	if (values.length !== (offset === 4 ? 6 : 16)) return { x: 0, y: 0 };
	return { x: values[offset] ?? 0, y: values[offset + 1] ?? 0 };
}

export function brnDrawerPopupTransform(popup: HTMLElement | null): BrnDrawerSwipeAreaTransformReading {
	if (popup === null) return { kind: 'not-observed' };
	const moved = translation(getComputedStyle(popup).transform);
	if (!Number.isFinite(moved.x) || !Number.isFinite(moved.y)) return { kind: 'not-observed' };
	return { kind: 'observed', translation: { x: brnPx(moved.x), y: brnPx(moved.y) } };
}
