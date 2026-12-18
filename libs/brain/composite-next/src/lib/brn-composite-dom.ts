import { type BrnPx, brnPx, type BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnCompositeField } from './brn-composite-token';
import type {
	BrnCompositeCaret,
	BrnCompositeKey,
	BrnCompositeMeasure,
	BrnCompositeModifierKey,
	BrnCompositeObservation,
} from './model/brn-composite-model';
import type { BrnCompositeAxisMeasure, BrnCompositeScrollMeasure } from './model/brn-composite-scroll';

interface Part {
	readonly element: HTMLElement;
}

const KEYS: readonly BrnCompositeKey[] = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
const MODIFIER_KEYS: readonly BrnCompositeModifierKey[] = ['Shift', 'Control', 'Alt', 'Meta'];
const AXES = {
	horizontal: { start: 'Left', end: 'Right', size: 'Width' },
	vertical: { start: 'Top', end: 'Bottom', size: 'Height' },
} as const;

export function brnCompositeKeyOf(key: string): BrnCompositeKey | null {
	return KEYS.find((candidate) => candidate === key) ?? null;
}

export function brnCompositeModifiersOf(event: KeyboardEvent): readonly BrnCompositeModifierKey[] {
	return MODIFIER_KEYS.filter((key) => event.getModifierState(key));
}

export function brnCompositeTargetOf(event: Event): EventTarget | null {
	return event.composedPath()[0] ?? event.target;
}

function softDisabled(element: HTMLElement): boolean {
	return element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true';
}

export function brnCompositeFieldOf(target: EventTarget | null): BrnCompositeField | null {
	if (target instanceof HTMLTextAreaElement) return target;
	return target instanceof HTMLInputElement && target.selectionStart !== null ? target : null;
}

export function brnCompositeCaretOf(event: KeyboardEvent): BrnCompositeCaret {
	const field = brnCompositeFieldOf(brnCompositeTargetOf(event));
	if (field === null || softDisabled(field)) return { kind: 'none' };
	return { kind: 'field', start: field.selectionStart, end: field.selectionEnd, length: field.value.length };
}

function hiddenByStyles(styles: CSSStyleDeclaration): boolean {
	return styles.visibility === 'hidden' || styles.visibility === 'collapse';
}

export function brnCompositeVisible(element: HTMLElement): boolean {
	const view = element.ownerDocument.defaultView;
	if (view === null || !element.isConnected) return false;
	const styles = view.getComputedStyle(element);
	if (hiddenByStyles(styles)) return false;
	if (typeof element.checkVisibility === 'function') return element.checkVisibility();
	return styles.display !== 'none' && styles.display !== 'contents';
}

export function brnCompositeMeasureOf(element: HTMLElement): BrnCompositeMeasure {
	return {
		connected: element.isConnected,
		visible: brnCompositeVisible(element),
		hidden: element.hidden,
		nativeDisabled: element.matches(':disabled'),
	};
}

function byDocumentPosition(a: Part, b: Part): number {
	if (a.element.nextElementSibling === b.element) return -1;
	if (b.element.nextElementSibling === a.element) return 1;
	return a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

export function brnCompositeInDocumentOrder<Item extends Part>(items: readonly Item[]): readonly Item[] {
	const connected = items.filter((item) => item.element.isConnected);
	const detached = items.filter((item) => !item.element.isConnected);
	return [...connected.sort(byDocumentPosition), ...detached];
}

export function brnCompositeObserved<Item extends Part>(
	items: readonly Item[],
): readonly BrnCompositeObservation<Item>[] {
	return brnCompositeInDocumentOrder(items).map((item) => ({ item, measure: brnCompositeMeasureOf(item.element) }));
}

export function brnCompositeItemAt<Item extends Part>(items: readonly Item[], target: EventTarget | null): Item | null {
	if (!(target instanceof Node)) return null;
	const holders = items.filter((item) => item.element.contains(target));
	return (
		holders.find((item) => holders.every((other) => item.element.contains(other.element) === (item === other))) ?? null
	);
}

export function brnCompositeTextDirectionOf(element: HTMLElement): BrnTextDirection {
	const view = element.ownerDocument.defaultView;
	if (view === null || typeof view.getComputedStyle !== 'function') return 'ltr';
	return view.getComputedStyle(element).direction === 'rtl' ? 'rtl' : 'ltr';
}

function cssPixels(value: string): BrnPx {
	return brnPx(Number.parseFloat(value) || 0);
}

function offsetWithin(container: HTMLElement, element: HTMLElement, side: 'offsetLeft' | 'offsetTop'): BrnPx {
	let total = 0;
	let current = element;
	while (current.offsetParent instanceof HTMLElement) {
		total += current[side];
		if (current.offsetParent === container) break;
		current = current.offsetParent;
	}
	return brnPx(total);
}

function axisMeasure(
	container: HTMLElement,
	element: HTMLElement,
	axis: keyof typeof AXES,
	containerStyles: CSSStyleDeclaration,
	elementStyles: CSSStyleDeclaration,
): BrnCompositeAxisMeasure {
	const { start, end, size } = AXES[axis];
	return {
		scroll: brnPx(container[`scroll${start}`]),
		clientSize: brnPx(container[`client${size}`]),
		scrollSize: brnPx(container[`scroll${size}`]),
		itemStart: offsetWithin(container, element, `offset${start}`),
		itemSize: brnPx(element[`offset${size}`]),
		paddingStart: cssPixels(containerStyles[`scrollPadding${start}`]),
		paddingEnd: cssPixels(containerStyles[`scrollPadding${end}`]),
		marginStart: cssPixels(elementStyles[`scrollMargin${start}`]),
		marginEnd: cssPixels(elementStyles[`scrollMargin${end}`]),
	};
}

export function brnCompositeScrollMeasureOf(
	container: HTMLElement,
	element: HTMLElement,
): BrnCompositeScrollMeasure | null {
	const view = container.ownerDocument.defaultView;
	if (view === null) return null;
	const containerStyles = view.getComputedStyle(container);
	const elementStyles = view.getComputedStyle(element);
	return {
		horizontal: axisMeasure(container, element, 'horizontal', containerStyles, elementStyles),
		vertical: axisMeasure(container, element, 'vertical', containerStyles, elementStyles),
	};
}

export function brnCompositeLabelOf(item: {
	readonly element: HTMLElement;
	label(): string | null | undefined;
	labelElement(): HTMLElement | undefined;
}): string | null {
	const label = item.label();
	if (label !== undefined) return label;
	return item.labelElement()?.textContent ?? item.element.textContent;
}
