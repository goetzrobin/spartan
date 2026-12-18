import type { BrnPx } from '@spartan-ng/brain/core';
import type {
	BrnSelectArrows,
	BrnSelectScrollDirection,
	BrnSelectScrollMeasure,
	BrnSelectScrollMetrics,
} from './brn-select-model';

export const BRN_SELECT_NO_ARROWS: BrnSelectArrows = { up: false, down: false };

function pixels(value: number): BrnPx {
	if (!Number.isFinite(value))
		throw new RangeError(
			`BrnSelect: a scroll position must be a finite number, got ${value}. ` +
				'A position that is not finite cannot be scrolled to. ' +
				'Fix: measure the list from a rendered element, such as `element.scrollTop`.',
		);
	return value as BrnPx;
}

export const BRN_SELECT_NO_PX: BrnPx = pixels(0);

export function brnSelectAddedPx(a: BrnPx, b: BrnPx): BrnPx {
	return pixels(a + b);
}

export function brnSelectNormalizedScroll(value: BrnPx, max: BrnPx, tolerance: BrnPx): BrnPx {
	if (max <= 0) return pixels(0);
	const clamped = Math.min(Math.max(value, 0), max);
	const nearStart = clamped <= tolerance;
	const nearEnd = max - clamped <= tolerance;
	if (nearStart && nearEnd) return clamped <= max - clamped ? pixels(0) : max;
	if (nearStart) return pixels(0);
	return nearEnd ? max : pixels(clamped);
}

export function brnSelectArrowsOf(metrics: BrnSelectScrollMetrics, tolerance: BrnPx): BrnSelectArrows {
	const top = brnSelectNormalizedScroll(metrics.scrollTop, metrics.maxScrollTop, tolerance);
	return { up: top > 0, down: top < metrics.maxScrollTop };
}

export function brnSelectAtScrollEdge(
	metrics: BrnSelectScrollMetrics,
	direction: BrnSelectScrollDirection,
	tolerance: BrnPx,
): boolean {
	const top = brnSelectNormalizedScroll(metrics.scrollTop, metrics.maxScrollTop, tolerance);
	switch (direction) {
		case 'up': {
			return top === 0;
		}
		case 'down': {
			return top === metrics.maxScrollTop;
		}
	}
}

function upTarget(measure: BrnSelectScrollMeasure, top: BrnPx, tolerance: BrnPx): BrnPx {
	const visibleTop = top + measure.arrowHeight - tolerance;
	const found = measure.items.findIndex((item) => item.top >= visibleTop);
	const firstVisible = Math.max(found, 0);
	const target = measure.items[Math.max(0, firstVisible - 1)];
	if (firstVisible === 0 || target === undefined) return pixels(0);
	return brnSelectNormalizedScroll(pixels(target.top - measure.arrowHeight), measure.maxScrollTop, tolerance);
}

function downTarget(measure: BrnSelectScrollMeasure, top: BrnPx, tolerance: BrnPx): BrnPx {
	const count = measure.items.length;
	const visibleBottom = top + measure.clientHeight - measure.arrowHeight + tolerance;
	const found = measure.items.findIndex((item) => item.top + item.height > visibleBottom);
	const lastVisible = found === -1 ? count - 1 : Math.max(0, found - 1);
	const targetIndex = Math.min(count - 1, lastVisible + 1);
	const target = measure.items[targetIndex];
	if (targetIndex <= lastVisible || target === undefined) return measure.maxScrollTop;
	return brnSelectNormalizedScroll(
		pixels(target.top + target.height - measure.clientHeight + measure.arrowHeight),
		measure.maxScrollTop,
		tolerance,
	);
}

export function brnSelectScrollTarget(
	measure: BrnSelectScrollMeasure,
	direction: BrnSelectScrollDirection,
	tolerance: BrnPx,
): BrnPx {
	const top = brnSelectNormalizedScroll(measure.scrollTop, measure.maxScrollTop, tolerance);
	switch (direction) {
		case 'up': {
			return upTarget(measure, top, tolerance);
		}
		case 'down': {
			return downTarget(measure, top, tolerance);
		}
	}
}
