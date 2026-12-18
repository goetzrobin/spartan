import type { BrnPopoverState } from '@spartan-ng/brain/popover-next';
import { brnMenuRevealScrollTop } from './model/brn-menu-navigation';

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

export function brnMenuReleasedOnHighlight(submenu: BrnPopoverState): boolean {
	return submenu.kind !== 'open' || submenu.owner.kind !== 'program';
}
