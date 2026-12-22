import { type BrnOrientation, brnPx, type BrnPx, type BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnFormControlMemberInput } from '@spartan-ng/brain/form-control-next';
import type {
	BrnSliderEdges,
	BrnSliderPressTarget,
	BrnSliderThumbEntry,
	BrnSliderThumbHit,
} from './model/brn-slider-model';

const INDICATOR = '[data-brn-slider-indicator]';

export interface BrnSliderAxis {
	readonly orientation: BrnOrientation;
	readonly direction: BrnTextDirection;
	readonly inverted: boolean;
}

export interface BrnSliderThumbElements {
	readonly thumb: HTMLElement | null;
	readonly input: HTMLInputElement | null;
}

function offset(styles: CSSStyleDeclaration, border: string, padding: string): number {
	return (
		(Number.parseFloat(styles.getPropertyValue(border)) || 0) +
		(Number.parseFloat(styles.getPropertyValue(padding)) || 0)
	);
}

export function brnSliderPointOf(
	event: { readonly clientX: number; readonly clientY: number },
	axis: BrnSliderAxis,
): BrnPx {
	return brnPx(axis.orientation === 'vertical' ? event.clientY : event.clientX);
}

function startEdgesOf(element: HTMLElement, axis: BrnSliderAxis): BrnSliderEdges {
	const rect = element.getBoundingClientRect();
	const styles = element.ownerDocument.defaultView?.getComputedStyle(element) ?? null;
	const read = (border: string, padding: string) => (styles === null ? 0 : offset(styles, border, padding));
	if (axis.orientation === 'vertical') {
		return {
			low: brnPx(rect.bottom - read('border-bottom-width', 'padding-bottom')),
			high: brnPx(rect.top + read('border-top-width', 'padding-top')),
		};
	}
	const start = read('border-inline-start-width', 'padding-inline-start');
	const end = read('border-inline-end-width', 'padding-inline-end');
	return axis.direction === 'rtl'
		? { low: brnPx(rect.right - start), high: brnPx(rect.left + end) }
		: { low: brnPx(rect.left + start), high: brnPx(rect.right - end) };
}

export function brnSliderEdgesOf(element: HTMLElement, axis: BrnSliderAxis): BrnSliderEdges {
	const { low, high } = startEdgesOf(element, axis);
	return axis.inverted ? { low: high, high: low } : { low, high };
}

export function brnSliderMidpointOf(element: HTMLElement, orientation: BrnOrientation): BrnPx {
	const rect = element.getBoundingClientRect();
	return brnPx(orientation === 'vertical' ? (rect.top + rect.bottom) / 2 : (rect.left + rect.right) / 2);
}

export function brnSliderHitsOf(
	thumbs: readonly BrnSliderThumbElements[],
	orientation: BrnOrientation,
): readonly BrnSliderThumbHit[] {
	return thumbs.map(({ thumb, input }) => ({
		midpoint: thumb === null ? brnPx(Number.MAX_SAFE_INTEGER) : brnSliderMidpointOf(thumb, orientation),
		disabled: thumb === null || input?.disabled === true,
	}));
}

export function brnSliderThumbAt(thumbs: readonly BrnSliderThumbElements[], target: EventTarget | null): number | null {
	if (!(target instanceof Node)) return null;
	const index = thumbs.findIndex(({ thumb }) => thumb?.contains(target) === true);
	return index === -1 ? null : index;
}

export function brnSliderPressTargetOf(
	thumbs: readonly BrnSliderThumbElements[],
	target: EventTarget | null,
	point: BrnPx,
	orientation: BrnOrientation,
): BrnSliderPressTarget {
	const index = brnSliderThumbAt(thumbs, target);
	const pressed = index === null ? undefined : thumbs[index];
	if (index !== null && pressed?.thumb) {
		if (pressed.input?.disabled === true) return { kind: 'disabled-thumb' };
		return { kind: 'thumb', index, offset: brnPx(point - brnSliderMidpointOf(pressed.thumb, orientation)) };
	}
	return { kind: target instanceof Element && target.closest(INDICATOR) !== null ? 'range' : 'track' };
}

export function brnSliderSomeDisabled(thumbs: readonly BrnSliderThumbElements[]): boolean {
	return thumbs.some(({ input }) => input?.disabled === true);
}

export function brnSliderActiveElement(element: HTMLElement): Element | null {
	const root = element.getRootNode();
	return root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
}

export function brnSliderLookup(element: HTMLElement, id: string): HTMLElement | null {
	const root = element.getRootNode();
	return root instanceof Document || root instanceof ShadowRoot ? root.getElementById(id) : null;
}

export function brnSliderThumbElementsOf(
	element: HTMLElement,
	thumbs: readonly BrnSliderThumbEntry[],
	inputIds: readonly string[],
): readonly BrnSliderThumbElements[] {
	return thumbs.map((thumb, index) => {
		const input = brnSliderLookup(element, inputIds[index] ?? '');
		return { thumb: brnSliderLookup(element, thumb.id), input: input instanceof HTMLInputElement ? input : null };
	});
}

export function brnSliderMemberInputs(thumbs: readonly BrnSliderThumbElements[]): readonly BrnFormControlMemberInput[] {
	return thumbs.flatMap(({ input }, index) => (input === null ? [] : [{ key: String(index), input, target: input }]));
}
