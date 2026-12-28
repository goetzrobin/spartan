import { brnComposedContains } from '@spartan-ng/brain/core';

function scrollsVertically(element: Element): boolean {
	const { overflowY } = getComputedStyle(element);
	return element.scrollHeight > element.clientHeight && (overflowY === 'auto' || overflowY === 'scroll');
}

function composedParent(element: Element): Element | null {
	const parent = element.assignedSlot ?? element.parentNode;
	if (parent instanceof ShadowRoot) return parent.host;
	return parent instanceof Element ? parent : null;
}

export function brnComboboxScrollerOf(list: Element | null, popup: Element | null): Element | null {
	if (popup === null) return null;
	for (let element = list; element !== null && brnComposedContains(popup, element); element = composedParent(element)) {
		if (scrollsVertically(element)) return element;
	}
	return null;
}
