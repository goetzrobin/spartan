import type { BrnPx } from '@spartan-ng/brain/core';

export interface BrnPoint {
	readonly x: number;
	readonly y: number;
}

export interface BrnBox {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

export type BrnPolygonSide = 'left' | 'right' | 'top' | 'bottom';

export const BRN_SAFE_POLYGON_BLEED = 5;

export function brnSideOf(from: BrnBox, target: BrnBox): BrnPolygonSide {
	if (target.left >= from.right - 1) return 'right';
	if (target.right <= from.left + 1) return 'left';
	return target.top >= from.top ? 'bottom' : 'top';
}

export function brnSafePolygon(
	exit: BrnPoint,
	target: BrnBox,
	side: BrnPolygonSide,
	bleed = BRN_SAFE_POLYGON_BLEED,
): readonly BrnPoint[] {
	const { left, top, right, bottom } = target;
	switch (side) {
		case 'right': {
			return [
				{ x: exit.x - bleed, y: exit.y },
				{ x: left, y: top - bleed },
				{ x: right, y: top - bleed },
				{ x: right, y: bottom + bleed },
				{ x: left, y: bottom + bleed },
			];
		}
		case 'left': {
			return [
				{ x: exit.x + bleed, y: exit.y },
				{ x: right, y: bottom + bleed },
				{ x: left, y: bottom + bleed },
				{ x: left, y: top - bleed },
				{ x: right, y: top - bleed },
			];
		}
		case 'bottom': {
			return [
				{ x: exit.x, y: exit.y - bleed },
				{ x: right + bleed, y: top },
				{ x: right + bleed, y: bottom },
				{ x: left - bleed, y: bottom },
				{ x: left - bleed, y: top },
			];
		}
		case 'top': {
			return [
				{ x: exit.x, y: exit.y + bleed },
				{ x: left - bleed, y: bottom },
				{ x: left - bleed, y: top },
				{ x: right + bleed, y: top },
				{ x: right + bleed, y: bottom },
			];
		}
	}
}

export function brnPointNearBox(point: BrnPoint, box: BrnBox, reach: BrnPx): boolean {
	const insideX = point.x >= box.left - reach && point.x <= box.right + reach;
	return insideX && point.y >= box.top - reach && point.y <= box.bottom + reach;
}

export function brnPointInPolygon(point: BrnPoint, polygon: readonly BrnPoint[]): boolean {
	let inside = false;
	for (const [index, a] of polygon.entries()) {
		const b = polygon.at(index - 1) ?? a;
		const crosses = a.y > point.y !== b.y > point.y;
		if (crosses && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
	}
	return inside;
}
