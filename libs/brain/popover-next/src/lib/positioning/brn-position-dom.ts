import type { BrnRect, BrnSize } from './brn-placement';
import type { BrnPosition } from './brn-position';

export type BrnCollisionBoundary = Element | 'viewport';

export interface BrnLayout {
	readonly reference: BrnRect;
	readonly floating: BrnSize;
	readonly boundary: BrnRect;
	readonly arrow: BrnSize | 'none';
}

function toRect(rect: DOMRectReadOnly): BrnRect {
	return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}

function viewport(document: Document): BrnRect {
	const root = document.documentElement;
	return { x: 0, y: 0, width: root.clientWidth, height: root.clientHeight };
}

function intersect(a: BrnRect, b: BrnRect): BrnRect {
	const x = Math.max(a.x, b.x);
	const y = Math.max(a.y, b.y);
	const right = Math.min(a.x + a.width, b.x + b.width);
	const bottom = Math.min(a.y + a.height, b.y + b.height);
	return { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
}

function sizeOf(element: HTMLElement): BrnSize {
	return { width: element.offsetWidth, height: element.offsetHeight };
}

export function brnReadLayout(
	anchor: Element,
	floating: HTMLElement,
	arrow: HTMLElement | 'none',
	boundary: BrnCollisionBoundary,
): BrnLayout {
	const screen = viewport(floating.ownerDocument);
	return {
		reference: toRect(anchor.getBoundingClientRect()),
		floating: sizeOf(floating),
		boundary: boundary === 'viewport' ? screen : intersect(toRect(boundary.getBoundingClientRect()), screen),
		arrow: arrow === 'none' ? 'none' : sizeOf(arrow),
	};
}

function round(value: number, window: Window): string {
	const ratio = window.devicePixelRatio || 1;
	return `${Math.round(value * ratio) / ratio}px`;
}

export function brnApplyPosition(
	floating: HTMLElement,
	arrow: HTMLElement | 'none',
	position: BrnPosition,
	reference: BrnRect,
): void {
	const window = floating.ownerDocument.defaultView;
	if (window === null) return;
	const style = floating.style;
	style.position = 'fixed';
	style.left = round(position.x, window);
	style.top = round(position.y, window);
	style.setProperty('--available-width', `${position.availableWidth}px`);
	style.setProperty('--available-height', `${position.availableHeight}px`);
	style.setProperty('--anchor-width', `${reference.width}px`);
	style.setProperty('--anchor-height', `${reference.height}px`);
	style.setProperty('--transform-origin', `${position.transformOrigin.x}px ${position.transformOrigin.y}px`);
	floating.dataset['side'] = position.side;
	floating.dataset['align'] = position.align;
	floating.toggleAttribute('data-anchor-hidden', position.anchorHidden);
	if (arrow === 'none' || position.arrowOffset === 'none') return;
	arrow.dataset['side'] = position.side;
	const alongX = position.side === 'top' || position.side === 'bottom';
	arrow.style.left = alongX ? round(position.arrowOffset, window) : '';
	arrow.style.top = alongX ? '' : round(position.arrowOffset, window);
}

export function brnWatchLayout(anchor: Element, floating: HTMLElement, onChange: () => void): () => void {
	const window = floating.ownerDocument.defaultView;
	if (window === null) return () => undefined;
	let frame: number | undefined;
	const schedule = () => {
		if (frame !== undefined) return;
		frame = window.requestAnimationFrame(() => {
			frame = undefined;
			onChange();
		});
	};
	const resizes = new window.ResizeObserver(schedule);
	resizes.observe(anchor);
	resizes.observe(floating);
	window.addEventListener('scroll', schedule, { capture: true, passive: true });
	window.addEventListener('resize', schedule, { passive: true });
	return () => {
		if (frame !== undefined) window.cancelAnimationFrame(frame);
		resizes.disconnect();
		window.removeEventListener('scroll', schedule, { capture: true });
		window.removeEventListener('resize', schedule);
	};
}
