import type { BrnOverlayPressSpot } from '../model/brn-overlay-press';

const SCROLLS = /auto|scroll/;
const LOCKED = /hidden|clip/;
const ROUNDING = 1;

function offsetIn(target: HTMLElement, event: MouseEvent, style: CSSStyleDeclaration): { x: number; y: number } {
	if (event.target === target) return { x: event.offsetX, y: event.offsetY };
	const { left, top, width, height } = target.getBoundingClientRect();
	return {
		x: ((event.clientX - left) * target.offsetWidth) / width - parseFloat(style.borderLeftWidth),
		y: ((event.clientY - top) * target.offsetHeight) / height - parseFloat(style.borderTopWidth),
	};
}

function onBar(across: number, start: number, bar: number, along: number, length: number): boolean {
	return bar > ROUNDING && across >= start && across < start + bar && along < length;
}

function onElementScrollbar(target: HTMLElement, event: MouseEvent): boolean {
	const style = getComputedStyle(target);
	const { clientWidth, clientHeight, offsetWidth, offsetHeight, scrollWidth, scrollHeight } = target;
	if (clientWidth === 0 || clientHeight === 0) return false;
	const { x, y } = offsetIn(target, event, style);
	const width = offsetWidth - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
	const height = offsetHeight - parseFloat(style.borderTopWidth) - parseFloat(style.borderBottomWidth);
	const gutters = style.scrollbarGutter.includes('both-edges') ? 2 : 1;
	const beside = (width - clientWidth) / gutters;
	const below = height - clientHeight;
	const corner = style.resize === 'none' ? 0 : Math.max(beside, below);
	const vertical = SCROLLS.test(style.overflowY) && scrollHeight > clientHeight;
	const horizontal = SCROLLS.test(style.overflowX) && scrollWidth > clientWidth;
	const rtl = style.direction === 'rtl';
	const start = rtl ? 0 : width - beside;
	const inline = rtl ? width - x : x;
	return (
		(vertical && onBar(x, start, beside, y, Math.min(clientHeight, height - corner))) ||
		(horizontal && onBar(y, clientHeight, below, inline, Math.min(width - beside, width - corner)))
	);
}

function viewportScroller(page: HTMLElement): HTMLElement {
	return getComputedStyle(page).overflowY === 'visible' ? page.ownerDocument.body : page;
}

function onPageScrollbar(page: HTMLElement, { clientX, clientY }: MouseEvent): boolean {
	const { clientWidth, clientHeight, scrollWidth, scrollHeight } = page;
	const { overflowX, overflowY } = getComputedStyle(viewportScroller(page));
	const vertical =
		!LOCKED.test(overflowY) &&
		scrollHeight > clientHeight &&
		clientX >= clientWidth + ROUNDING &&
		clientY < clientHeight;
	return (
		vertical ||
		(!LOCKED.test(overflowX) &&
			scrollWidth > clientWidth &&
			clientY >= clientHeight + ROUNDING &&
			clientX < clientWidth)
	);
}

export function brnPressSpot(event: MouseEvent): BrnOverlayPressSpot {
	const [target] = event.composedPath();
	if (!(target instanceof HTMLElement)) return 'content';
	const page = target === target.ownerDocument.documentElement;
	return (page ? onPageScrollbar(target, event) : onElementScrollbar(target, event)) ? 'scrollbar' : 'content';
}
