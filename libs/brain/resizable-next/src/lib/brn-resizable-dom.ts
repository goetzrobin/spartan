import type { DestroyRef } from '@angular/core';
import { type BrnOrientation, brnPx, type BrnPx, type BrnTextDirection } from '@spartan-ng/brain/core';
import { brnRectOf, brnViableHitTarget } from './brn-resizable-stacking';
import {
	type BrnGroupChild,
	brnHitRegions,
	brnMatchHitRegion,
	type BrnOffsetBox,
	type BrnPointerPrecision,
} from './model/brn-resizable-hit-regions';
import { brnDuplicateId } from './model/brn-resizable-layout';
import type { BrnElementOffset, BrnPanelMeasure, BrnPanelMetrics, BrnSeparation } from './model/brn-resizable-model';

export type BrnLayoutStorage = Pick<Storage, 'getItem' | 'setItem'>;

interface Part {
	readonly element: HTMLElement;
}

function cssPixels(value: string | undefined): BrnPx {
	const pixels = parseFloat(value ?? '');
	return brnPx(Number.isFinite(pixels) ? pixels : 0);
}

function unique(kind: string, ids: readonly string[]): void {
	const duplicate = brnDuplicateId(ids);
	if (duplicate !== null) {
		throw new Error(
			`${kind} ids must be unique; id "${duplicate}" was used more than once. ` +
				'The group stores sizes and layouts by id. ' +
				`Fix: give each ${kind.toLowerCase()} its own \`id\`.`,
		);
	}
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

export function brnSeparationAround<Panel extends Part, Handle extends Part>(
	panels: readonly Panel[],
	handle: Handle,
): BrnSeparation<Panel, Handle> | null {
	const before = panels.filter((panel) => precedes(panel.element, handle.element)).at(-1);
	const after = panels.find((panel) => precedes(handle.element, panel.element));
	return before === undefined || after === undefined ? null : { panels: [before, after], handle };
}

export function brnOffsetBox(element: HTMLElement): BrnOffsetBox {
	return {
		offsetLeft: brnPx(element.offsetLeft),
		offsetTop: brnPx(element.offsetTop),
		offsetWidth: brnPx(element.offsetWidth),
		offsetHeight: brnPx(element.offsetHeight),
	};
}

export function brnOffsetsOf<Item extends Part>(items: readonly Item[]): readonly BrnElementOffset<Item>[] {
	return items.map((item) => ({ item, box: brnOffsetBox(item.element) }));
}

export function brnGroupChildren<Panel extends Part, Handle extends Part>(
	group: HTMLElement,
	panels: readonly Panel[],
	handles: readonly Handle[],
): readonly BrnGroupChild<Panel, Handle>[] {
	return Array.from(group.children).flatMap((element): BrnGroupChild<Panel, Handle>[] => {
		if (!(element instanceof HTMLElement)) return [];
		const box = brnOffsetBox(element);
		const rect = brnRectOf(element);
		const panel = panels.find((candidate) => candidate.element === element);
		if (panel !== undefined) return [{ kind: 'panel', item: panel, box, rect }];
		if (element.hasAttribute('data-panel')) return [];
		const handle = handles.find((candidate) => candidate.element === element);
		if (handle !== undefined || element.hasAttribute('data-separator')) {
			return [{ kind: 'separator', item: handle ?? null, box, rect }];
		}
		return [{ kind: 'other', box, rect }];
	});
}

export function brnIsCoarsePointer(view: Window | null): boolean {
	return view?.matchMedia('(pointer: coarse)').matches ?? false;
}

export function brnPointerPrecisionOf(view: Window | null): BrnPointerPrecision {
	return brnIsCoarsePointer(view) ? 'coarse' : 'fine';
}

export function brnMeasure(panels: readonly Part[], orientation: BrnOrientation): BrnPx {
	const vertical = orientation === 'vertical';
	return brnPx(
		panels.reduce((total, panel) => {
			const rect = panel.element.getBoundingClientRect();
			return total + (vertical ? rect.height : rect.width);
		}, 0),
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

export interface BrnPointerListeners {
	readonly pressed: (event: PointerEvent) => void;
	readonly moved: (event: PointerEvent) => void;
	readonly released: (event: PointerEvent) => void;
	readonly cancelled: (event: PointerEvent) => void;
	readonly captureLost: (event: PointerEvent) => void;
	readonly left: () => void;
}

export function brnListenToPointer(
	document: Document,
	host: HTMLElement,
	destroyRef: DestroyRef,
	listeners: BrnPointerListeners,
): void {
	const pressed = listeners.pressed as EventListener;
	document.addEventListener('pointerdown', pressed, { capture: true });
	const entries: readonly (readonly [string, (event: PointerEvent) => void])[] = [
		['pointermove', listeners.moved],
		['pointerup', listeners.released],
		['pointercancel', listeners.cancelled],
		['lostpointercapture', listeners.captureLost],
		[
			'pointerleave',
			() => {
				listeners.left();
			},
		],
	];
	for (const [type, listener] of entries) host.addEventListener(type, listener as EventListener);
	destroyRef.onDestroy(() => {
		document.removeEventListener('pointerdown', pressed, { capture: true });
		for (const [type, listener] of entries) host.removeEventListener(type, listener as EventListener);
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

export function brnPanelMetricsOf(document: Document, element: HTMLElement): BrnPanelMetrics {
	const view = document.defaultView;
	const style = view?.getComputedStyle(element);
	const root = view?.getComputedStyle(document.documentElement);
	return {
		fontSize: cssPixels(style?.fontSize),
		rootFontSize: cssPixels(root?.fontSize),
		viewportWidth: brnPx(view?.innerWidth ?? 0),
		viewportHeight: brnPx(view?.innerHeight ?? 0),
	};
}

export function brnReadingDirectionOf(document: Document, element: HTMLElement): BrnTextDirection {
	return document.defaultView?.getComputedStyle(element).direction === 'rtl' ? 'rtl' : 'ltr';
}

export function brnMeasuresOf<Panel extends Part>(
	document: Document,
	panels: readonly Panel[],
): readonly BrnPanelMeasure<Panel>[] {
	return panels.map((panel) => ({ panel, metrics: brnPanelMetricsOf(document, panel.element) }));
}

export function brnRegionAt<Panel extends Part, Handle extends Part>(
	group: HTMLElement,
	panels: readonly Panel[],
	handles: readonly Handle[],
	orientation: BrnOrientation,
	minimum: BrnPx,
	event: { readonly clientX: number; readonly clientY: number; readonly target: EventTarget | null },
): BrnSeparation<Panel, Handle> | null {
	const regions = brnHitRegions(orientation, brnGroupChildren(group, panels, handles), minimum);
	const match = brnMatchHitRegion(orientation, regions, { x: brnPx(event.clientX), y: brnPx(event.clientY) });
	if (match === null || !brnViableHitTarget(group, match.rect, event.target)) return null;
	return { panels: match.panels, handle: match.handle };
}
