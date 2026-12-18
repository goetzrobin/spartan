import type { BrnPx } from '@spartan-ng/brain/core';
import { brnDrawerPixels } from './brn-drawer-pixels';

export type BrnDrawerSnapPoint = number | string;

export interface BrnDrawerResolvedSnapPoint {
	readonly value: BrnDrawerSnapPoint;
	readonly height: BrnPx;
	readonly offset: BrnPx;
}

export interface BrnDrawerSnapLayout {
	readonly popupHeight: BrnPx;
	readonly viewportHeight: BrnPx;
	readonly rootFontSize: BrnPx;
}

const SAME_HEIGHT_TOLERANCE = 1;

export function brnDrawerSnapPointSwipeMovement(baseOffset: number, movement: number): number {
	const nextOffset = baseOffset + movement;
	if (nextOffset >= 0) {
		return movement;
	}
	return -Math.sqrt(-nextOffset) - baseOffset;
}

export function brnDrawerClosestIndex(values: readonly number[], target: number): number {
	return values.reduce(
		(closest, value, index) => {
			const distance = Math.abs(value - target);
			return distance < closest.distance ? { index, distance } : closest;
		},
		{ index: -1, distance: Infinity },
	).index;
}

function scaledValue(snapPoint: BrnDrawerSnapPoint, layout: BrnDrawerSnapLayout): number | null {
	if (typeof snapPoint === 'number') {
		return snapPoint <= 1 ? snapPoint * layout.viewportHeight : snapPoint;
	}
	const trimmed = snapPoint.trim();
	if (trimmed.endsWith('rem')) {
		return Number.parseFloat(trimmed) * layout.rootFontSize;
	}
	if (trimmed.endsWith('px')) {
		return Number.parseFloat(trimmed);
	}
	return null;
}

export function brnDrawerSnapPointHeight(snapPoint: BrnDrawerSnapPoint, layout: BrnDrawerSnapLayout): BrnPx | null {
	if (!Number.isFinite(layout.viewportHeight) || layout.viewportHeight <= 0) {
		return null;
	}
	const value = scaledValue(snapPoint, layout);
	if (value === null || !Number.isFinite(value)) {
		return null;
	}
	return brnDrawerPixels(Math.min(Math.max(value, 0), Math.min(layout.popupHeight, layout.viewportHeight)));
}

export function brnDrawerResolveSnapPoints(
	snapPoints: readonly BrnDrawerSnapPoint[],
	layout: BrnDrawerSnapLayout,
): readonly BrnDrawerResolvedSnapPoint[] {
	if (layout.viewportHeight <= 0 || layout.popupHeight <= 0) {
		return [];
	}
	return snapPoints
		.reduceRight<readonly BrnDrawerResolvedSnapPoint[]>((kept, value) => {
			const height = brnDrawerSnapPointHeight(value, layout);
			if (height === null || kept.some((point) => Math.abs(point.height - height) <= SAME_HEIGHT_TOLERANCE)) {
				return kept;
			}
			return [...kept, { value, height, offset: brnDrawerPixels(layout.popupHeight - height) }];
		}, [])
		.slice()
		.reverse();
}

export function brnDrawerActiveSnapPoint(
	active: BrnDrawerSnapPoint | null,
	resolved: readonly BrnDrawerResolvedSnapPoint[],
	layout: BrnDrawerSnapLayout,
): BrnDrawerResolvedSnapPoint | null {
	if (active === null) {
		return null;
	}
	const exact = resolved.find((point) => Object.is(point.value, active));
	if (exact) {
		return exact;
	}
	const height = brnDrawerSnapPointHeight(active, layout);
	if (height === null) {
		return null;
	}
	return (
		resolved[
			brnDrawerClosestIndex(
				resolved.map((point) => point.height),
				height,
			)
		] ?? null
	);
}
