import type { DestroyRef } from '@angular/core';
import { brnPx } from '@spartan-ng/brain/core';
import { BRN_TABS_PREHYDRATION_ATTRIBUTE, BRN_TABS_PREHYDRATION_SCRIPT } from './brn-tabs-prehydration';
import type { BrnTabsDomParts, BrnTabsMachine, BrnTabsTabRef } from './brn-tabs-token';
import { brnTabsRegistered, brnTabsRegisteredPanels } from './model/brn-tabs-derived';
import type { BrnTabsBox, BrnTabsPlacement } from './model/brn-tabs-model';

const MAX_LAYOUT_ROUNDING_ERROR = 2;
const PERCENT = 100;
const MATRIX_2D_LENGTH = 6;
const MATRIX_3D_LENGTH = 16;
const MATRIX_2D_X = 4;
const MATRIX_2D_Y = 5;
const MATRIX_3D_X = 12;
const MATRIX_3D_Y = 13;
const TAB_SELECTOR = '[role="tab"]';

interface Offset {
	readonly left: number;
	readonly top: number;
}

const UNMEASURED: Offset = { left: 0, top: 0 };

interface Size {
	readonly width: number;
	readonly height: number;
}

export function brnTabsInDocumentOrder<Part extends { readonly element: HTMLElement }>(
	parts: readonly Part[],
): readonly Part[] {
	return [...parts].sort((a, b) =>
		a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
	);
}

export function brnTabsPlacementsOf(tabs: readonly BrnTabsTabRef[]): readonly BrnTabsPlacement<BrnTabsDomParts>[] {
	return brnTabsInDocumentOrder(tabs).map((tab) => {
		const rect = 'getBoundingClientRect' in tab.element ? tab.element.getBoundingClientRect() : UNMEASURED;
		return { tab, left: brnPx(rect.left), top: brnPx(rect.top) };
	});
}

function cssDimensions(element: HTMLElement): Size {
	const css = getComputedStyle(element);
	const width = Number.parseFloat(css.width) || 0;
	const height = Number.parseFloat(css.height) || 0;
	if (Math.round(width) !== element.offsetWidth || Math.round(height) !== element.offsetHeight) {
		return { width: element.offsetWidth, height: element.offsetHeight };
	}
	return { width, height };
}

function cumulativeOffset(element: HTMLElement): Offset {
	const parent = element.offsetParent;
	if (!(parent instanceof HTMLElement)) return { left: element.offsetLeft, top: element.offsetTop };
	const rest = cumulativeOffset(parent);
	return {
		left: element.offsetLeft + parent.clientLeft + rest.left,
		top: element.offsetTop + parent.clientTop + rest.top,
	};
}

function parentOf(node: Node): Node | null {
	if (node instanceof HTMLElement && node.assignedSlot !== null) return node.assignedSlot;
	if (node.parentNode !== null) return node.parentNode;
	return node instanceof ShadowRoot ? node.host : null;
}

function scrollBetween(node: Node | null, ancestor: HTMLElement): Offset {
	if (node === null || node === ancestor || node === node.ownerDocument?.body) return { left: 0, top: 0 };
	if (node === node.ownerDocument?.documentElement) return { left: 0, top: 0 };
	const rest = scrollBetween(parentOf(node), ancestor);
	if (!(node instanceof HTMLElement)) return rest;
	return { left: rest.left + node.scrollLeft, top: rest.top + node.scrollTop };
}

function layoutOffset(element: HTMLElement, ancestor: HTMLElement): Offset {
	const own = cumulativeOffset(element);
	const base = cumulativeOffset(ancestor);
	const scrolled = scrollBetween(parentOf(element), ancestor);
	return {
		left: own.left - base.left - ancestor.clientLeft - scrolled.left,
		top: own.top - base.top - ancestor.clientTop - scrolled.top,
	};
}

function matrixTranslation(transform: string): Offset {
	const matrix = /matrix(?:3d)?\(([^)]+)\)/.exec(transform);
	const values = matrix?.[1]?.split(', ').map(Number.parseFloat) ?? [];
	if (values.length === MATRIX_2D_LENGTH) return { left: values[MATRIX_2D_X] ?? 0, top: values[MATRIX_2D_Y] ?? 0 };
	if (values.length === MATRIX_3D_LENGTH) return { left: values[MATRIX_3D_X] ?? 0, top: values[MATRIX_3D_Y] ?? 0 };
	return { left: 0, top: 0 };
}

function translateLength(value: string | undefined, reference: number): number {
	if (value === undefined || value === '') return 0;
	const numeric = Number.parseFloat(value);
	if (!Number.isFinite(numeric)) return 0;
	return value.endsWith('%') ? (numeric / PERCENT) * reference : numeric;
}

function ownTranslation(element: HTMLElement): Offset {
	const css = getComputedStyle(element);
	const matrix = matrixTranslation(css.transform);
	if (css.translate === '' || css.translate === 'none') return matrix;
	const parts = css.translate.split(' ');
	return {
		left: matrix.left + translateLength(parts[0], element.offsetWidth),
		top: matrix.top + translateLength(parts[1], element.offsetHeight),
	};
}

export function brnMeasureTabsIndicator(list: HTMLElement, tab: HTMLElement): BrnTabsBox | null {
	if (!tab.isConnected || !list.isConnected) return null;
	const size = cssDimensions(tab);
	const listSize = cssDimensions(list);
	const tabRect = tab.getBoundingClientRect();
	const listRect = list.getBoundingClientRect();
	const scaleX = listSize.width > 0 ? listRect.width / listSize.width : 1;
	const scaleY = listSize.height > 0 ? listRect.height / listSize.height : 1;
	const layout = layoutOffset(tab, list);
	const rectLeft = (tabRect.left - listRect.left) / scaleX + list.scrollLeft - list.clientLeft;
	const rectTop = (tabRect.top - listRect.top) / scaleY + list.scrollTop - list.clientTop;
	const translation = ownTranslation(tab);
	const precise =
		Math.abs(rectLeft - translation.left - layout.left) <= MAX_LAYOUT_ROUNDING_ERROR &&
		Math.abs(rectTop - translation.top - layout.top) <= MAX_LAYOUT_ROUNDING_ERROR;
	const left = precise ? rectLeft : layout.left;
	const top = precise ? rectTop : layout.top;
	return {
		left: brnPx(left),
		top: brnPx(top),
		right: brnPx(list.scrollWidth - left - size.width),
		bottom: brnPx(list.scrollHeight - top - size.height),
		width: brnPx(size.width),
		height: brnPx(size.height),
	};
}

export function brnObserveTabsLayout(list: HTMLElement, destroyRef: DestroyRef, changed: () => void): void {
	if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return;
	const sizes = new ResizeObserver(changed);
	const watch = (): void => {
		sizes.observe(list);
		for (const tab of Array.from(list.querySelectorAll(TAB_SELECTOR))) sizes.observe(tab);
	};
	const nodes = new MutationObserver(watch);
	watch();
	nodes.observe(list, { childList: true, subtree: true });
	destroyRef.onDestroy(() => {
		sizes.disconnect();
		nodes.disconnect();
	});
}

export function brnTabsRegisteredElements(machine: BrnTabsMachine): readonly HTMLElement[] {
	return [...brnTabsRegistered(machine), ...brnTabsRegisteredPanels(machine)].map((part) => part.element);
}

function touches(nodes: NodeList, parts: readonly HTMLElement[]): boolean {
	return Array.from(nodes).some((node) => parts.some((part) => node === part || node.contains(part)));
}

export function brnObserveTabsParts(
	root: HTMLElement,
	destroyRef: DestroyRef,
	parts: () => readonly HTMLElement[],
	moved: () => void,
): void {
	if (typeof MutationObserver === 'undefined') return;
	const nodes = new MutationObserver((records) => {
		const registered = parts();
		const hit = records.some(
			(record) => touches(record.addedNodes, registered) || touches(record.removedNodes, registered),
		);
		if (hit) moved();
	});
	nodes.observe(root, { childList: true, subtree: true });
	destroyRef.onDestroy(() => {
		nodes.disconnect();
	});
}

export function brnWatchTabsPointerEnd(document: Document, destroyRef: DestroyRef, ended: () => void): void {
	if (destroyRef.destroyed) return;
	const controller = new AbortController();
	const forget = destroyRef.onDestroy(() => {
		controller.abort();
	});
	const end = (): void => {
		controller.abort();
		forget();
		ended();
	};
	document.addEventListener('pointerup', end, { signal: controller.signal });
	document.addEventListener('pointercancel', end, { signal: controller.signal });
	document.addEventListener('mouseup', end, { signal: controller.signal });
}

export function brnTabsNativeButton(element: HTMLElement): boolean {
	return element instanceof HTMLButtonElement;
}

export type BrnTabsNativeClickKeys = 'enter-and-space' | 'enter' | 'none';

const INPUT_BUTTON_TYPES: readonly string[] = ['button', 'submit', 'reset', 'image'];

export function brnTabsNativeClickKeys(element: HTMLElement): BrnTabsNativeClickKeys {
	if (element instanceof HTMLButtonElement) return 'enter-and-space';
	if (element instanceof HTMLInputElement && INPUT_BUTTON_TYPES.includes(element.type)) return 'enter-and-space';
	if ((element instanceof HTMLAnchorElement || element instanceof HTMLAreaElement) && element.href !== '')
		return 'enter';
	return 'none';
}

export function brnTabsDropNativeDisabled(element: HTMLElement): void {
	element.removeAttribute('disabled');
}

export function brnTabsPlacePrehydrationScript(document: Document, indicator: HTMLElement, nonce: string | null): void {
	const parent = indicator.parentNode;
	if (parent === null) return;
	const script = document.createElement('script');
	script.setAttribute(BRN_TABS_PREHYDRATION_ATTRIBUTE, '');
	if (nonce !== null) script.setAttribute('nonce', nonce);
	script.textContent = BRN_TABS_PREHYDRATION_SCRIPT;
	parent.insertBefore(script, indicator.nextSibling);
}

export function brnTabsDropPrehydrationScript(indicator: HTMLElement): void {
	const next = indicator.nextElementSibling;
	if (next?.hasAttribute(BRN_TABS_PREHYDRATION_ATTRIBUTE) === true) next.remove();
}
