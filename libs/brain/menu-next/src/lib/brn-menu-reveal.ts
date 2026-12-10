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
