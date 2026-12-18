import type { BrnMenuEntry } from './model/brn-menu-model';
import { type BrnMenuItemFocusability, brnMenuRevealScrollTop } from './model/brn-menu-navigation';

export interface BrnMenuEntrySource {
	readonly element: HTMLElement;
	focusability(): BrnMenuItemFocusability;
	label(): string | null;
}

export function brnRevealInList(list: HTMLElement | null, element: HTMLElement): void {
	if (list === null) return;
	const top = list.getBoundingClientRect().top + list.clientTop;
	const next = brnMenuRevealScrollTop(
		element.getBoundingClientRect(),
		{ top, bottom: top + list.clientHeight },
		list.scrollTop,
	);
	if (next !== list.scrollTop) list.scrollTop = next;
}

export function brnVisible(element: HTMLElement): boolean {
	return typeof element.checkVisibility !== 'function' || element.checkVisibility();
}

export function brnInDocumentOrder(a: { readonly element: HTMLElement }, b: { readonly element: HTMLElement }): number {
	return a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

export function brnMenuVisibleItems<Item extends BrnMenuEntrySource>(items: readonly Item[]): Item[] {
	return items.filter((item) => brnVisible(item.element)).sort(brnInDocumentOrder);
}

export function brnMenuEntries<Item extends BrnMenuEntrySource>(items: readonly Item[]): BrnMenuEntry<Item>[] {
	return brnMenuVisibleItems(items).map((item) => ({
		item,
		focusability: item.focusability(),
		label: item.label(),
	}));
}

export function brnMenuItemHolding<Item extends BrnMenuEntrySource>(
	items: readonly Item[],
	node: EventTarget | null,
): Item | null {
	if (!(node instanceof Node)) return null;
	return items.find((item) => item.element.contains(node)) ?? null;
}
