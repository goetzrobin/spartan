import type { DestroyRef } from '@angular/core';
import { brnPx, type BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnTabsPagingLabel, BrnTabsPagingMetrics } from './model/brn-tabs-paging-model';

export interface BrnTabsPagingElements {
	readonly host: HTMLElement;
	readonly viewport: HTMLElement;
	readonly content: HTMLElement;
}

export const BRN_TABS_VIEWPORT_ATTRIBUTE = 'data-brn-tabs-viewport';
export const BRN_TABS_CONTENT_ATTRIBUTE = 'data-brn-tabs-content';

export function brnTabsPagingElementsOf(host: HTMLElement): BrnTabsPagingElements | null {
	const viewport = host.querySelector<HTMLElement>(`[${BRN_TABS_VIEWPORT_ATTRIBUTE}]`);
	const content = host.querySelector<HTMLElement>(`[${BRN_TABS_CONTENT_ATTRIBUTE}]`);
	return viewport === null || content === null ? null : { host, viewport, content };
}

export function brnTabsPagingDirectionOf(element: HTMLElement): BrnTextDirection {
	return getComputedStyle(element).direction === 'rtl' ? 'rtl' : 'ltr';
}

export function brnTabsPagingMetricsOf(
	elements: BrnTabsPagingElements,
	direction: BrnTextDirection,
): BrnTabsPagingMetrics {
	return {
		view: brnPx(elements.viewport.offsetWidth),
		content: brnPx(elements.content.scrollWidth),
		host: brnPx(elements.host.offsetWidth),
		direction,
	};
}

export function brnTabsPagingLabelOf(
	label: HTMLElement,
	content: HTMLElement,
	direction: BrnTextDirection,
): BrnTabsPagingLabel {
	if (direction === 'ltr') {
		return { before: brnPx(label.offsetLeft), after: brnPx(label.offsetLeft + label.offsetWidth) };
	}
	const after = content.offsetWidth - label.offsetLeft;
	return { before: brnPx(after - label.offsetWidth), after: brnPx(after) };
}

export function brnResetTabsPagingScroll(viewport: HTMLElement, direction: BrnTextDirection): void {
	viewport.scrollLeft = direction === 'ltr' ? 0 : viewport.scrollWidth - viewport.offsetWidth;
}

export function brnObserveTabsPaging(
	elements: BrnTabsPagingElements,
	destroyRef: DestroyRef,
	changed: () => void,
): void {
	if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return;
	const sizes = new ResizeObserver(changed);
	const watch = (): void => {
		sizes.observe(elements.host);
		sizes.observe(elements.content);
		for (const child of Array.from(elements.content.children)) sizes.observe(child);
	};
	const nodes = new MutationObserver(() => {
		watch();
		changed();
	});
	watch();
	nodes.observe(elements.content, { childList: true, subtree: true, characterData: true });
	destroyRef.onDestroy(() => {
		sizes.disconnect();
		nodes.disconnect();
	});
}

export function brnListenPassively(
	element: HTMLElement,
	type: string,
	destroyRef: DestroyRef,
	listener: () => void,
): void {
	element.addEventListener(type, listener, { passive: true });
	destroyRef.onDestroy(() => {
		element.removeEventListener(type, listener);
	});
}

export function brnTabsLabelAt(target: EventTarget | null, host: HTMLElement): HTMLElement | null {
	if (!(target instanceof HTMLElement)) return null;
	const label = target.closest<HTMLElement>('[role="tab"]');
	return label !== null && host.contains(label) ? label : null;
}
