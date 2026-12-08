import type { DestroyRef } from '@angular/core';
import { brnPx, type BrnPx } from '@spartan-ng/brain/core';
import { brnDuplicateId } from './model/brn-resizable-layout';
import type { BrnOrientation, BrnPivots, BrnReadingDirection } from './model/brn-resizable-model';
import type { BrnSizeContext } from './model/brn-resizable-units';

export type BrnLayoutStorage = Pick<Storage, 'getItem' | 'setItem'>;

function cssPixels(value: string | undefined): BrnPx {
	const pixels = parseFloat(value ?? '');
	return brnPx(Number.isFinite(pixels) ? pixels : 0);
}

const NO_PIVOTS: BrnPivots = [-1, -1];

interface Part {
	readonly element: HTMLElement;
}

function unique(kind: string, ids: readonly string[]): void {
	const duplicate = brnDuplicateId(ids);
	if (duplicate !== null) throw new Error(`${kind} ids must be unique; id "${duplicate}" was used more than once`);
}

export function brnAssertUniqueIds(
	panels: readonly { panelId(): string }[],
	handles: readonly { handleId(): string }[],
): void {
	unique(
		'Panel',
		panels.map((panel) => panel.panelId()),
	);
	unique(
		'Separator',
		handles.map((handle) => handle.handleId()),
	);
}

function precedes(first: Element, second: Element): boolean {
	return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

export function brnPivotsOf(panels: readonly Part[], handle: Part): BrnPivots {
	const before = panels.filter((panel) => precedes(panel.element, handle.element));
	const after = panels.findIndex((panel) => precedes(handle.element, panel.element));
	return before.length === 0 || after < 0 ? NO_PIVOTS : [before.length - 1, after];
}

export function brnMeasure(panels: readonly Part[], orientation: BrnOrientation): BrnPx {
	const vertical = orientation === 'vertical';
	return brnPx(
		panels.reduce((total, panel) => total + (vertical ? panel.element.offsetHeight : panel.element.offsetWidth), 0),
	);
}

export function brnObserveSize(element: HTMLElement, destroyRef: DestroyRef, measure: () => void): void {
	measure();
	const observer = new ResizeObserver(measure);
	observer.observe(element);
	destroyRef.onDestroy(() => {
		observer.disconnect();
	});
}

export function brnCapturePointer(element: HTMLElement, pointerId: number): void {
	try {
		element.setPointerCapture(pointerId);
	} catch (error) {
		if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error;
	}
}

export function brnReleasePointer(element: HTMLElement, pointerId: number): void {
	if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
}

export function brnLayoutStorageOf(storage: BrnLayoutStorage | null, document: Document): BrnLayoutStorage {
	return storage ?? document.defaultView?.localStorage ?? { getItem: () => null, setItem: () => undefined };
}

export function brnSizeContextOf(document: Document, element: HTMLElement, groupSize: BrnPx): BrnSizeContext {
	const view = document.defaultView;
	const style = view?.getComputedStyle(element);
	const root = view?.getComputedStyle(document.documentElement);
	return {
		groupSize,
		fontSize: cssPixels(style?.fontSize),
		rootFontSize: cssPixels(root?.fontSize),
		viewportWidth: brnPx(view?.innerWidth ?? 0),
		viewportHeight: brnPx(view?.innerHeight ?? 0),
	};
}

export function brnReadingDirectionOf(document: Document, element: HTMLElement): BrnReadingDirection {
	return document.defaultView?.getComputedStyle(element).direction === 'rtl' ? 'rtl' : 'ltr';
}
