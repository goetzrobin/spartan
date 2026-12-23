import type { BrnMenuFocusedControl } from './model/brn-menu-hover';

export function brnMenuSpokenText(node: Node): string {
	if (node instanceof Element && node.getAttribute('aria-hidden') === 'true') return '';
	if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
	return Array.from(node.childNodes, brnMenuSpokenText).join('');
}

export function brnMenuControlIn(content: HTMLElement | null, node: EventTarget | null): BrnMenuFocusedControl {
	if (!(node instanceof Node) || content?.contains(node) !== true) return { kind: 'outside-menu' };
	if (node instanceof HTMLTextAreaElement) return { kind: 'textarea' };
	if (node instanceof HTMLInputElement) return { kind: 'input', type: node.type };
	return node instanceof HTMLElement && node.isContentEditable ? { kind: 'editable' } : { kind: 'other' };
}

const IME_KEY_CODE = 229;

export function brnMenuComposing(event: KeyboardEvent): boolean {
	return event.isComposing || event.keyCode === IME_KEY_CODE;
}

export function brnMenuWebKit(): boolean {
	return typeof CSS !== 'undefined' && CSS.supports('-webkit-backdrop-filter', 'none');
}

/** An Apple system, where the screen reader can be VoiceOver. */
export function brnMenuApple(element: Element): boolean {
	return /^(mac|iphone|ipad|ipod)/i.test(element.ownerDocument.defaultView?.navigator.platform ?? '');
}

export function brnMenuAndroid(element: Element): boolean {
	return /android/i.test(element.ownerDocument.defaultView?.navigator.userAgent ?? '');
}
