const SCROLLS = new Set(['auto', 'scroll', 'overlay']);

function scrollsVertically(element: Element): boolean {
	return element.scrollHeight > element.clientHeight && SCROLLS.has(getComputedStyle(element).overflowY);
}

export function brnComboboxScrollerOf(list: Element | null, popup: Element | null): Element | null {
	for (let element = list; element !== null && popup?.contains(element) === true; element = element.parentElement) {
		if (scrollsVertically(element)) return element;
	}
	return null;
}
