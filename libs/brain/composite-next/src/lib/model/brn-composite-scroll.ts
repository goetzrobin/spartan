import type { BrnPx, BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnCompositeOrientation } from './brn-composite-model';

export interface BrnCompositeAxisMeasure {
	readonly scroll: BrnPx;
	readonly clientSize: BrnPx;
	readonly scrollSize: BrnPx;
	readonly itemStart: BrnPx;
	readonly itemSize: BrnPx;
	readonly paddingStart: BrnPx;
	readonly paddingEnd: BrnPx;
	readonly marginStart: BrnPx;
	readonly marginEnd: BrnPx;
}

export interface BrnCompositeScrollMeasure {
	readonly horizontal: BrnCompositeAxisMeasure;
	readonly vertical: BrnCompositeAxisMeasure;
}

export interface BrnCompositeScrollPosition {
	readonly left: BrnPx;
	readonly top: BrnPx;
}

function pixels(value: number): BrnPx {
	if (!Number.isFinite(value))
		throw new RangeError(
			`BrnComposite: a scroll position must be a finite number, got ${value}. ` +
				'A position that is not finite cannot be scrolled to. ' +
				'Fix: measure the scroll position from a rendered element, such as `element.scrollTop`.',
		);
	return value as BrnPx;
}

export function brnCompositeAxisScroll(axis: BrnCompositeAxisMeasure, enabled: boolean, preferEnd: boolean): BrnPx {
	if (!enabled || axis.clientSize >= axis.scrollSize) return axis.scroll;
	const startEdge = axis.itemStart - axis.marginStart;
	const endEdge = axis.itemStart + axis.itemSize + axis.marginEnd;
	const overflowsStart = startEdge < axis.scroll + axis.paddingStart;
	const overflowsEnd = endEdge > axis.scroll + axis.clientSize - axis.paddingEnd;
	if (overflowsEnd && (preferEnd || !overflowsStart)) return pixels(endEdge - axis.clientSize + axis.paddingEnd);
	return overflowsStart ? pixels(startEdge - axis.paddingStart) : axis.scroll;
}

export function brnCompositeScrollPosition(
	measure: BrnCompositeScrollMeasure,
	direction: BrnTextDirection,
	orientation: BrnCompositeOrientation,
): BrnCompositeScrollPosition {
	return {
		left: brnCompositeAxisScroll(measure.horizontal, orientation !== 'vertical', direction === 'ltr'),
		top: brnCompositeAxisScroll(measure.vertical, orientation !== 'horizontal', false),
	};
}
