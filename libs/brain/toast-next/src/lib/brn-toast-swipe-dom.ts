import { type BrnPx, brnPx } from '@spartan-ng/brain/core';
import type { BrnToastTransform } from './model/brn-toast-swipe';
import { brnToastPoint } from './model/brn-toast-swipe-geometry';

export const BRN_TOAST_SWIPE_IGNORE_SELECTOR =
	'button,a,input,textarea,[role="button"],[data-base-ui-swipe-ignore],[data-swipe-ignore]';

export function brnToastElementTransform(element: HTMLElement): BrnToastTransform {
	const view = element.ownerDocument.defaultView;
	const transform = view === null ? 'none' : view.getComputedStyle(element).transform;
	if (transform === 'none' || transform === '') return { origin: brnToastPoint(0, 0), scale: 1 };
	const matrix = new DOMMatrixReadOnly(transform);
	return {
		origin: brnToastPoint(matrix.m41, matrix.m42),
		scale: matrix.is2D ? Math.hypot(matrix.m11, matrix.m12) : matrix.m11,
	};
}

export function brnToastNaturalHeight(element: HTMLElement): BrnPx {
	const previous = element.style.height;
	element.style.height = 'auto';
	const height = element.offsetHeight;
	element.style.height = previous;
	return brnPx(height);
}
