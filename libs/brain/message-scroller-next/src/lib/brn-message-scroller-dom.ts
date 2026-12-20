import { brnPx } from '@spartan-ng/brain/core';
import type { BrnMessageScrollerMachine, BrnMessageScrollerSnapshot } from './brn-message-scroller-token';
import type { BrnMessageScrollerItemProbe } from './model/brn-message-scroller-model';

export const BRN_MESSAGE_SCROLLER_SPACER_ATTRIBUTE = 'data-message-scroller-spacer';

export const BRN_MESSAGE_SCROLLER_SCROLL_KEYS: readonly string[] = [
	'ArrowDown',
	'ArrowUp',
	'End',
	'Home',
	'PageDown',
	'PageUp',
	' ',
];

function cssPixels(value: string | undefined): number {
	if (value === undefined || value === '') return 0;
	const pixels = Number.parseFloat(value);
	return Number.isFinite(pixels) ? pixels : 0;
}

function styleOf(element: HTMLElement): CSSStyleDeclaration | null {
	const view = element.ownerDocument.defaultView;
	return view === null || typeof view.getComputedStyle !== 'function' ? null : view.getComputedStyle(element);
}

export function brnMessageScrollerGap(element: HTMLElement | null): number {
	const style = element === null ? null : styleOf(element);
	if (style === null) return 0;
	return cssPixels(style.rowGap === 'normal' ? style.gap : style.rowGap);
}

export function brnMessageScrollerPadding(element: HTMLElement): { readonly start: number; readonly end: number } {
	const style = styleOf(element);
	if (style === null) return { start: 0, end: 0 };
	return {
		start: cssPixels(style.paddingBlockStart || style.paddingTop),
		end: cssPixels(style.paddingBlockEnd || style.paddingBottom),
	};
}

export function brnMessageScrollerItemsOf(content: HTMLElement, spacer: HTMLElement | null): readonly HTMLElement[] {
	const view = content.ownerDocument.defaultView;
	if (view === null) return [];
	return Array.from(content.children).filter(
		(child): child is HTMLElement =>
			child instanceof view.HTMLElement &&
			child !== spacer &&
			!child.hasAttribute(BRN_MESSAGE_SCROLLER_SPACER_ATTRIBUTE),
	);
}

function probeOf(item: HTMLElement, viewportTop: number): BrnMessageScrollerItemProbe<HTMLElement> {
	const rect = item.getBoundingClientRect();
	const messageId = item.dataset['messageId'];
	return {
		part: item,
		messageId: messageId === undefined || messageId === '' ? null : messageId,
		anchor: item.dataset['scrollAnchor'] === 'true',
		top: brnPx(rect.top - viewportTop),
		height: brnPx(rect.height),
	};
}

export function brnMeasureMessageScroller(state: BrnMessageScrollerMachine): BrnMessageScrollerSnapshot {
	if (state.kind === 'destroyed' || state.viewport === null || state.content === null) return null;
	const viewport = state.viewport;
	if (typeof viewport.getBoundingClientRect !== 'function') return null;
	const { content, spacer } = state.content;
	const viewportRect = viewport.getBoundingClientRect();
	const padding = brnMessageScrollerPadding(content);
	const spacerHeight = spacer === null ? 0 : spacer.getBoundingClientRect().height;
	const items = brnMessageScrollerItemsOf(content, spacer);
	return {
		scrollTop: brnPx(viewport.scrollTop),
		clientHeight: brnPx(viewport.clientHeight),
		scrollHeight: brnPx(viewport.scrollHeight),
		viewportHeight: brnPx(viewportRect.height),
		paddingStart: brnPx(padding.start),
		paddingEnd: brnPx(padding.end),
		spacerHeight: brnPx(spacerHeight),
		items: items.map((item) => probeOf(item, viewportRect.top)),
		nested: state.messages
			.filter((message) => !items.includes(message.part) && content.contains(message.part))
			.map((message) => probeOf(message.part, viewportRect.top)),
	};
}

export function brnSizeMessageScrollerSpacer(spacer: HTMLElement, height: number): void {
	spacer.hidden = height === 0;
	spacer.style.height = `${height}px`;
	spacer.style.marginTop = height > 0 ? `${-brnMessageScrollerGap(spacer.parentElement)}px` : '';
}

export function brnObserveMessageScrollerResize(
	element: HTMLElement,
	onDestroy: (stop: () => void) => void,
	resized: () => void,
): void {
	const view = element.ownerDocument.defaultView;
	if (view === null || typeof view.ResizeObserver !== 'function') return;
	const observer = new view.ResizeObserver(() => {
		resized();
	});
	observer.observe(element);
	onDestroy(() => {
		observer.disconnect();
	});
}

export function brnObserveMessageScrollerChildren(
	element: HTMLElement,
	onDestroy: (stop: () => void) => void,
	changed: () => void,
): void {
	const view = element.ownerDocument.defaultView;
	if (view === null || typeof view.MutationObserver !== 'function') return;
	const observer = new view.MutationObserver(() => {
		changed();
	});
	observer.observe(element, { childList: true });
	onDestroy(() => {
		observer.disconnect();
	});
}
