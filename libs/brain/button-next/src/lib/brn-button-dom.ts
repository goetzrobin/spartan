import type { BrnPointerType } from '@spartan-ng/brain/core';
import type { BrnButtonKeyAction } from './model/brn-button-keys';

const REGION_MARKER = 'data-brn-button-announcer';
const REGION_STYLE =
	'position: fixed; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;';
const LABEL_SEPARATOR = /\s+/;
const POINTER_TYPES: Readonly<Record<string, BrnPointerType>> = { touch: 'touch', pen: 'pen' };

export function brnPointerTypeOf(event: PointerEvent): BrnPointerType {
	return POINTER_TYPES[event.pointerType] ?? 'mouse';
}

export function brnIsLink(element: HTMLElement): boolean {
	return element instanceof HTMLAnchorElement && element.hasAttribute('href');
}

export function brnDispatchClick(target: HTMLElement, source: KeyboardEvent): void {
	const view = target.ownerDocument.defaultView;
	if (view === null) return;
	target.dispatchEvent(
		new view.PointerEvent('click', {
			bubbles: true,
			cancelable: true,
			composed: true,
			detail: 0,
			pointerType: '',
			shiftKey: source.shiftKey,
			ctrlKey: source.ctrlKey,
			altKey: source.altKey,
			metaKey: source.metaKey,
		}),
	);
}

export function brnApplyAction(action: BrnButtonKeyAction, event: Event): boolean {
	switch (action) {
		case 'pass': {
			return false;
		}
		case 'prevent':
		case 'prevent-and-click': {
			event.preventDefault();
			return action === 'prevent-and-click';
		}
		case 'swallow': {
			event.preventDefault();
			event.stopImmediatePropagation();
			return false;
		}
		case 'click': {
			return true;
		}
	}
}

export function brnRegionOf(document: Document): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[${REGION_MARKER}]`);
}

export function brnCreateRegion(document: Document): void {
	const region = document.createElement('div');
	region.setAttribute('aria-live', 'assertive');
	region.setAttribute(REGION_MARKER, '');
	region.setAttribute('style', REGION_STYLE);
	document.body.appendChild(region);
}

export function brnAnnouncement(document: Document, id: string): HTMLElement | null {
	const element = document.getElementById(id);
	const region = brnRegionOf(document);
	if (element === null || region === null) return null;
	const labels = (element.getAttribute('aria-labelledby') ?? '')
		.split(LABEL_SEPARATOR)
		.filter((labelId) => labelId.length > 0 && document.getElementById(labelId) !== null);
	const node = document.createElement('div');
	node.setAttribute('role', 'img');
	node.setAttribute('aria-labelledby', labels.join(' ') || id);
	region.appendChild(node);
	return node;
}
