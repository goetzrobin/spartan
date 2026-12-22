import { type BrnPx, brnPx } from '@spartan-ng/brain/core';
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

type BrnCompositeSide = (typeof AXES)[keyof typeof AXES]['start'];

export function brnCompositeKeyOf(key: string): BrnCompositeKey | null {
	return KEYS.find((candidate) => candidate === key) ?? null;
}

const BRN_COMPOSITE_ROOT_ATTRIBUTE = 'data-composite-root';

export function brnCompositeRootReads(event: KeyboardEvent, from: Element): boolean {
	return brnCompositeKeyOf(event.key) !== null && from.closest(`[${BRN_COMPOSITE_ROOT_ATTRIBUTE}]`) !== null;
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

function cssPixels(value: string): BrnPx {
	return brnPx(Number.parseFloat(value) || 0);
}

function offsetInPage(element: HTMLElement, side: BrnCompositeSide): number {
	const parent = element.offsetParent;
	if (!(parent instanceof HTMLElement)) return element[`offset${side}`];
	return element[`offset${side}`] + parent[`client${side}`] + offsetInPage(parent, side);
}

function composedParentOf(element: HTMLElement): Node | null {
	const parent = element.assignedSlot ?? element.parentNode;
	return parent instanceof ShadowRoot ? parent.host : parent;
}

function scrolledBetween(container: HTMLElement, element: HTMLElement, side: BrnCompositeSide): number {
	const parent = composedParentOf(element);
	if (!(parent instanceof HTMLElement) || parent === container || parent === element.ownerDocument.body) return 0;
	return parent[`scroll${side}`] + scrolledBetween(container, parent, side);
}

function offsetWithin(container: HTMLElement, element: HTMLElement, side: BrnCompositeSide): BrnPx {
	const start = offsetInPage(element, side) - offsetInPage(container, side) - container[`client${side}`];
	return brnPx(start - scrolledBetween(container, element, side));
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
		itemStart: offsetWithin(container, element, start),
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
