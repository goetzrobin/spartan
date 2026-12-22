import { brnPx } from '@spartan-ng/brain/core';
import type { BrnPxPoint } from '@spartan-ng/brain/core/pure';
import type {
	BrnDrawerKeyboardFocusTarget,
	BrnDrawerKeyboardInlineStyle,
	BrnDrawerKeyboardScroller,
} from './model/brn-drawer-keyboard-model';
import type { BrnDrawerKeyboardViewportReading } from './model/brn-drawer-keyboard-viewport';

const KEYBOARD_INPUT_TYPES: readonly string[] = ['email', 'number', 'password', 'search', 'tel', 'text', 'url'];
const SMALL_VIEWPORT_PROBE = 'position:fixed;top:0;height:100svh;visibility:hidden';

export function brnDrawerIsHTMLElement(value: unknown): value is HTMLElement {
	if (typeof value !== 'object' || value === null || !('nodeType' in value)) return false;
	const view = (value as Node).ownerDocument?.defaultView;
	return view !== null && view !== undefined && value instanceof view.HTMLElement;
}

export function brnDrawerEventTarget(event: Event): EventTarget | null {
	return event.composedPath()[0] ?? event.target;
}

export function brnDrawerContains(parent: Element, child: Element): boolean {
	if (parent.contains(child)) return true;
	if (!(child.getRootNode() instanceof ShadowRoot)) return false;
	for (let node: Node | null = child; node !== null; node = node instanceof ShadowRoot ? node.host : node.parentNode) {
		if (node === parent) return true;
	}
	return false;
}

export function brnDrawerClosest(node: Node | null, selector: string): Element | null {
	for (let current: Node | null = node; current !== null;) {
		if (current instanceof Element && current.matches(selector)) return current;
		current =
			(current as Element).assignedSlot ?? current.parentNode ?? (current instanceof ShadowRoot ? current.host : null);
	}
	return null;
}

export function brnDrawerActiveElement(doc: Document): Element | null {
	let element = doc.activeElement;
	while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
	return element;
}

function brnDrawerKeyboardInput(element: HTMLElement): boolean {
	if (element.isContentEditable) return true;
	const view = element.ownerDocument.defaultView;
	if (view === null) return false;
	const typed =
		element instanceof view.HTMLTextAreaElement ||
		(element instanceof view.HTMLInputElement && KEYBOARD_INPUT_TYPES.includes(element.type));
	return typed && !element.matches(':disabled');
}

function brnDrawerEditingHost(element: HTMLElement): HTMLElement {
	let host = element;
	while (host.parentElement?.isContentEditable) host = host.parentElement;
	return host;
}

export function brnDrawerKeyboardField(target: EventTarget | null): HTMLElement | null {
	if (!brnDrawerIsHTMLElement(target)) return null;
	if (brnDrawerKeyboardInput(target)) return target.isContentEditable ? brnDrawerEditingHost(target) : target;
	const label = brnDrawerClosest(target, 'label');
	const control = label instanceof HTMLLabelElement ? label.control : null;
	return brnDrawerIsHTMLElement(control) && brnDrawerKeyboardInput(control) ? control : null;
}

export function brnDrawerContainedField(root: HTMLElement, target: EventTarget | null): HTMLElement | null {
	const field = brnDrawerKeyboardField(target);
	return field !== null && brnDrawerContains(root, field) ? field : null;
}

export function brnDrawerKeyboardViewport(view: Window): BrnDrawerKeyboardViewportReading {
	const visual = view.visualViewport;
	if (!visual) return { kind: 'unavailable' };
	const probe = view.document.createElement('div');
	probe.style.cssText = SMALL_VIEWPORT_PROBE;
	view.document.body.appendChild(probe);
	const smallViewportHeight = probe.offsetHeight;
	probe.remove();
	return {
		kind: 'available',
		scale: visual.scale,
		layoutHeight: brnPx(view.innerHeight),
		layoutWidth: brnPx(view.innerWidth),
		visualHeight: brnPx(visual.height),
		visualTop: brnPx(visual.offsetTop),
		smallViewportHeight: brnPx(smallViewportHeight),
	};
}

export function brnDrawerPageScroll(view: Window): BrnPxPoint {
	return { x: brnPx(view.scrollX), y: brnPx(view.scrollY) };
}

function brnDrawerInlineStyle(element: HTMLElement): BrnDrawerKeyboardInlineStyle {
	return { opacity: element.style.opacity, transform: element.style.transform, transition: element.style.transition };
}

export function brnDrawerKeyboardFocusTarget(
	root: HTMLElement,
	related: EventTarget | null,
): BrnDrawerKeyboardFocusTarget<HTMLElement> {
	const field = brnDrawerContainedField(root, related);
	if (field === null) return { kind: 'none' };
	const rect = field.getBoundingClientRect();
	return { kind: 'field', field, top: brnPx(rect.top), bottom: brnPx(rect.bottom), style: brnDrawerInlineStyle(field) };
}

export function brnDrawerOverrideGeometry(element: HTMLElement, translateY: number): BrnDrawerKeyboardInlineStyle {
	const previous = brnDrawerInlineStyle(element);
	element.style.transition = 'none';
	element.style.opacity = '0';
	element.style.transform = `translateY(${translateY}px)`;
	return previous;
}

export function brnDrawerRestoreGeometry(element: HTMLElement, previous: BrnDrawerKeyboardInlineStyle): void {
	element.style.opacity = previous.opacity;
	element.style.transform = previous.transform;
	element.style.transition = previous.transition;
}

function brnDrawerParentNode(node: Node): Node | null {
	if (node.nodeName === 'HTML') return null;
	const parent = (node as Element).assignedSlot ?? node.parentNode;
	return parent instanceof ShadowRoot ? parent.host : parent;
}

function brnDrawerScrollableY(element: HTMLElement, intent: boolean): boolean {
	const overflowY = getComputedStyle(element).overflowY;
	if (overflowY !== 'auto' && overflowY !== 'scroll') return false;
	return intent ? element.clientHeight > 0 : element.scrollHeight > element.clientHeight;
}

function brnDrawerScrollableAncestor(start: Node | null, root: HTMLElement, intent: boolean): HTMLElement | null {
	const last = ['HTML', 'BODY', '#document'];
	for (let node = start; node instanceof Element && node !== root && !last.includes(node.nodeName);) {
		if (brnDrawerIsHTMLElement(node) && brnDrawerScrollableY(node, intent)) return node;
		node = brnDrawerParentNode(node);
	}
	return brnDrawerScrollableY(root, intent) ? root : null;
}

export function brnDrawerKeyboardScroller(
	field: HTMLElement,
	root: HTMLElement,
): BrnDrawerKeyboardScroller<HTMLElement> {
	const start = brnDrawerParentNode(field);
	const scroller = brnDrawerScrollableAncestor(start, root, false) ?? brnDrawerScrollableAncestor(start, root, true);
	if (scroller === null) return { kind: 'none' };
	const rect = scroller.getBoundingClientRect();
	const styles = getComputedStyle(scroller);
	return {
		kind: 'found',
		scroller,
		top: brnPx(rect.top),
		bottom: brnPx(rect.bottom),
		baseline: {
			overflowAnchor: scroller.style.overflowAnchor,
			paddingBottom: scroller.style.paddingBottom,
			scrollPaddingBottom: scroller.style.scrollPaddingBottom,
			computedPaddingBottom: brnPx(Number.parseFloat(styles.paddingBottom) || 0),
			computedScrollPaddingBottom: brnPx(Number.parseFloat(styles.scrollPaddingBottom) || 0),
		},
	};
}

export function brnDrawerFocusWithoutScroll(field: HTMLElement): void {
	const focused = brnDrawerActiveElement(field.ownerDocument) === field;
	const previous = brnDrawerOverrideGeometry(field, -2000);
	try {
		if (focused) field.blur();
		field.focus({ preventScroll: true });
	} finally {
		brnDrawerRestoreGeometry(field, previous);
	}
}

export function brnDrawerDispatchKeyboardClick(target: HTMLElement, point: BrnPxPoint): void {
	const view = target.ownerDocument.defaultView;
	const Click = view?.PointerEvent ?? view?.MouseEvent ?? MouseEvent;
	target.dispatchEvent(
		new Click('click', { bubbles: true, cancelable: true, clientX: point.x, clientY: point.y, detail: 1, view }),
	);
}

export function brnDrawerAnimateScroll(scroller: HTMLElement, top: number): void {
	const reduced = scroller.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
	scroller.scrollTo({ top, behavior: reduced === true ? 'auto' : 'smooth' });
}
