import { type BrnOrientation, brnPx, brnTextDirectionOf } from '@spartan-ng/brain/core';
import type { BrnScrollAreaMachine, BrnScrollAreaMessage } from './brn-scroll-area-token';
import { brnScrollAreaCapturing, brnScrollAreaScrollbarRendered } from './model/brn-scroll-area-derived';
import type { BrnScrollAreaPosition } from './model/brn-scroll-area-model';
import type {
	BrnScrollAreaAxisProbe,
	BrnScrollAreaMeasurement,
	BrnScrollAreaPointer,
	BrnScrollAreaViewportProbe,
} from './model/brn-scroll-area-probe';

export const BRN_SCROLL_AREA_DISABLE_SCROLLBAR_CLASS = 'brn-disable-scrollbar';
export const BRN_SCROLL_AREA_CONTENT_CLASS = 'brn-scroll-area-content';

const OVERFLOW_VARIABLES = [
	'--scroll-area-overflow-x-start',
	'--scroll-area-overflow-x-end',
	'--scroll-area-overflow-y-start',
	'--scroll-area-overflow-y-end',
] as const;

const OVERFLOW_RESET = OVERFLOW_VARIABLES.map((name) => `${name}:initial`).join(';');

export const BRN_SCROLL_AREA_STYLES =
	`.${BRN_SCROLL_AREA_DISABLE_SCROLLBAR_CLASS}{scrollbar-width:none}` +
	`@supports not (scrollbar-width:none){.${BRN_SCROLL_AREA_DISABLE_SCROLLBAR_CLASS}::-webkit-scrollbar{display:none}}` +
	`@supports (-webkit-backdrop-filter:none){@layer{.${BRN_SCROLL_AREA_CONTENT_CLASS}{${OVERFLOW_RESET}}}}`;

const STYLE_MARKER = 'data-brn-scroll-area-styles';

export function brnInstallScrollAreaStyles(document: Document, nonce: string | null): void {
	const head = document.head;
	if (head.querySelector(`style[${STYLE_MARKER}]`) !== null) return;
	const style = document.createElement('style');
	style.setAttribute(STYLE_MARKER, '');
	if (nonce !== null) style.setAttribute('nonce', nonce);
	style.textContent = BRN_SCROLL_AREA_STYLES;
	head.appendChild(style);
	brnRegisterScrollAreaVariables(document);
}

function brnRegisterScrollAreaVariables(document: Document): void {
	const css = document.defaultView?.CSS;
	if (css === undefined || typeof css.registerProperty !== 'function') return;
	if (css.supports('(-webkit-backdrop-filter:none)')) return;
	for (const name of OVERFLOW_VARIABLES) {
		try {
			css.registerProperty({ name, syntax: '<length>', inherits: false, initialValue: '0px' });
		} catch {
			continue;
		}
	}
}

function offset(element: Element, property: 'margin' | 'padding', orientation: BrnOrientation): number {
	const view = element.ownerDocument.defaultView;
	if (view === null) return 0;
	const styles = view.getComputedStyle(element);
	const start = parseFloat(
		orientation === 'horizontal' ? styles[`${property}InlineStart`] : styles[`${property}BlockStart`],
	);
	const end = parseFloat(orientation === 'horizontal' ? styles[`${property}InlineEnd`] : styles[`${property}BlockEnd`]);
	const safeStart = Number.isFinite(start) ? start : 0;
	if (orientation === 'horizontal' && property === 'margin') return safeStart * 2;
	return safeStart + (Number.isFinite(end) ? end : 0);
}

function axisProbe(state: BrnScrollAreaMachine, orientation: BrnOrientation): BrnScrollAreaAxisProbe | null {
	if (state.kind === 'destroyed') return null;
	const slot = state.parts.scrollbars[orientation];
	if (slot === null || !slot.part.isConnected || !brnScrollAreaScrollbarRendered(state, orientation)) return null;
	const scrollbar = slot.part;
	const vertical = orientation === 'vertical';
	const rect = scrollbar.getBoundingClientRect();
	const thumb = state.parts.thumbs[orientation]?.part ?? null;
	return {
		track: {
			size: brnPx(vertical ? scrollbar.offsetHeight : scrollbar.offsetWidth),
			thickness: brnPx(vertical ? scrollbar.offsetWidth : scrollbar.offsetHeight),
			padding: brnPx(offset(scrollbar, 'padding', orientation)),
			start: brnPx(vertical ? rect.top : rect.left),
		},
		thumb: !thumb?.isConnected
			? null
			: {
					size: brnPx(vertical ? thumb.offsetHeight : thumb.offsetWidth),
					margin: brnPx(offset(thumb, 'margin', orientation)),
				},
	};
}

function viewportProbe(viewport: HTMLElement): BrnScrollAreaViewportProbe {
	return {
		clientHeight: brnPx(viewport.clientHeight),
		scrollHeight: brnPx(viewport.scrollHeight),
		clientWidth: brnPx(viewport.clientWidth),
		scrollWidth: brnPx(viewport.scrollWidth),
		scrollTop: brnPx(viewport.scrollTop),
		scrollLeft: brnPx(viewport.scrollLeft),
		snapType: viewport.style.scrollSnapType,
	};
}

function rendered(viewport: HTMLElement): boolean {
	return typeof viewport.checkVisibility !== 'function' || viewport.checkVisibility();
}

function presentViewport(state: BrnScrollAreaMachine): HTMLElement | null {
	const viewport = state.kind === 'destroyed' ? null : state.parts.viewport;
	return viewport?.isConnected === true ? viewport : null;
}

export function brnScrollAreaViewportRendered(state: BrnScrollAreaMachine): boolean {
	const present = presentViewport(state);
	return present === null || rendered(present);
}

export function brnMeasureScrollArea(state: BrnScrollAreaMachine, root: HTMLElement): BrnScrollAreaMeasurement {
	const present = presentViewport(state);
	return {
		viewport: present === null ? null : viewportProbe(present),
		direction: brnTextDirectionOf(present ?? root),
		axes: { horizontal: axisProbe(state, 'horizontal'), vertical: axisProbe(state, 'vertical') },
	};
}

export function brnScrollAreaPointerOf(event: PointerEvent): BrnScrollAreaPointer {
	return {
		pointerId: event.pointerId,
		button: event.button,
		buttons: event.buttons,
		clientX: brnPx(event.clientX),
		clientY: brnPx(event.clientY),
	};
}

export function brnScrollAreaPositionOf(viewport: HTMLElement): BrnScrollAreaPosition {
	return { x: brnPx(viewport.scrollLeft), y: brnPx(viewport.scrollTop) };
}

export function brnObserveScrollAreaResize(
	element: HTMLElement,
	onDestroy: (stop: () => void) => void,
	resized: () => void,
): void {
	const view = element.ownerDocument.defaultView;
	if (view === null || typeof view.ResizeObserver !== 'function') return;
	const observer = new view.ResizeObserver(() => {
		resized();
	});
	observer.observe(element);
	onDestroy(() => {
		observer.disconnect();
	});
}

export type BrnScrollAreaCaptureRead = Extract<BrnScrollAreaMessage, { readonly type: 'capture-read' }>;

export function brnReadScrollAreaCapture(state: BrnScrollAreaMachine): BrnScrollAreaCaptureRead | null {
	const capturing = brnScrollAreaCapturing(state);
	if (capturing === null) return null;
	const { thumb, pointerId } = capturing;
	return { type: 'capture-read', thumb, pointerId, held: thumb.hasPointerCapture(pointerId) };
}
