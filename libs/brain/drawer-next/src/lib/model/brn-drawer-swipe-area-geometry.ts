import { type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';
import { type BrnDrawerPoint, brnDrawerAttribute } from './brn-drawer-gesture';
import type { BrnDrawerSwipeDirection } from './brn-drawer-model';
import type { BrnDrawerSwipeAreaAxis } from './brn-drawer-swipe-area';

export const BRN_DRAWER_SWIPE_OPEN_RATIO = 0.5;
export const BRN_DRAWER_SWIPE_OPEN_FALLBACK = 40;

export interface BrnDrawerSwipeAreaPopupSize {
	readonly popupWidth: BrnPx;
	readonly popupHeight: BrnPx;
}

export type BrnDrawerSwipeAreaTransformReading =
	{ readonly kind: 'not-observed' } | { readonly kind: 'observed'; readonly translation: BrnDrawerPoint };

export type BrnDrawerSwipeAreaClosedOffset =
	{ readonly kind: 'unresolved' } | { readonly kind: 'resolved'; readonly offset: BrnPx };

export const BRN_DRAWER_SWIPE_AREA_TRANSFORM_EPSILON = 0.5;

export function brnDrawerSwipeHorizontal(direction: BrnDrawerSwipeDirection): boolean {
	return direction === 'left' || direction === 'right';
}

export function brnDrawerSwipeAreaPopupSize(
	direction: BrnDrawerSwipeDirection,
	size: BrnDrawerSwipeAreaPopupSize,
): BrnPx {
	return brnDrawerSwipeHorizontal(direction) ? size.popupWidth : size.popupHeight;
}

export function brnDrawerSwipeOpenThreshold(popupSize: BrnPx): number {
	return popupSize > 0 ? popupSize * BRN_DRAWER_SWIPE_OPEN_RATIO : BRN_DRAWER_SWIPE_OPEN_FALLBACK;
}

export function brnDrawerSwipeAreaResolveClosed(
	closed: BrnDrawerSwipeAreaClosedOffset,
	transform: BrnDrawerSwipeAreaTransformReading,
	direction: BrnDrawerSwipeDirection,
	size: BrnDrawerSwipeAreaPopupSize,
): BrnDrawerSwipeAreaClosedOffset {
	const extent = brnDrawerSwipeAreaPopupSize(direction, size);
	if (closed.kind === 'resolved' || transform.kind === 'not-observed' || extent <= 0) return closed;
	const translation = transform.translation;
	const along = Math.abs(brnDrawerSwipeHorizontal(direction) ? translation.x : translation.y);
	const offset = along > BRN_DRAWER_SWIPE_AREA_TRANSFORM_EPSILON ? Math.min(extent, along) : extent;
	return { kind: 'resolved', offset: brnPx(offset) };
}

export function brnDrawerSwipeAreaClosedDistance(closed: BrnDrawerSwipeAreaClosedOffset, size: BrnPx): BrnPx {
	switch (closed.kind) {
		case 'unresolved': {
			return size;
		}
		case 'resolved': {
			return closed.offset;
		}
	}
}

export function brnDrawerSwipeAreaLocked(
	axis: BrnDrawerSwipeAreaAxis,
	direction: BrnDrawerSwipeDirection,
	offset: BrnDrawerPoint,
): BrnDrawerSwipeAreaAxis {
	if (axis !== 'unlocked') return axis;
	switch (brnDrawerAttribute(direction, offset.x, offset.y)) {
		case 'drawer-axis': {
			return 'open-axis';
		}
		case 'cross-axis': {
			return 'cross-axis';
		}
		case 'unattributed': {
			return 'unlocked';
		}
	}
}
