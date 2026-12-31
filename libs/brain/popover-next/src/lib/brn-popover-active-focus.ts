import { brnComposedContains } from '@spartan-ng/brain/core';

export type BrnActiveFocus = 'dropped' | 'inside' | 'inside-hidden' | 'elsewhere' | 'elsewhere-hidden';

export function brnDeepActiveElement(document: Document): Element | null {
	let active = document.activeElement;
	while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
	return active;
}

export function brnActiveFocus(document: Document, popup: Element | null): BrnActiveFocus {
	const active = brnDeepActiveElement(document);
	if (active === null || active === document.body) return 'dropped';
	const hidden = active instanceof HTMLElement && !active.checkVisibility();
	if (popup !== null && brnComposedContains(popup, active)) return hidden ? 'inside-hidden' : 'inside';
	return hidden ? 'elsewhere-hidden' : 'elsewhere';
}

export function brnFocusGone(focus: BrnActiveFocus): boolean {
	switch (focus) {
		case 'dropped':
		case 'inside-hidden':
		case 'elsewhere-hidden': {
			return true;
		}
		case 'inside':
		case 'elsewhere': {
			return false;
		}
	}
}

export function brnFocusFree(focus: BrnActiveFocus): boolean {
	switch (focus) {
		case 'dropped':
		case 'inside':
		case 'inside-hidden': {
			return true;
		}
		case 'elsewhere':
		case 'elsewhere-hidden': {
			return false;
		}
	}
}
