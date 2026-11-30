export type BrnSide = 'top' | 'right' | 'bottom' | 'left';
export type BrnAlign = 'start' | 'center' | 'end';
export type BrnDirection = 'ltr' | 'rtl';
export type BrnAxis = 'x' | 'y';

export interface BrnPlacement {
	readonly side: BrnSide;
	readonly align: BrnAlign;
}

export interface BrnSize {
	readonly width: number;
	readonly height: number;
}

export interface BrnRect extends BrnSize {
	readonly x: number;
	readonly y: number;
}

export interface BrnPoint {
	readonly x: number;
	readonly y: number;
}

const oppositeSides: Readonly<Record<BrnSide, BrnSide>> = {
	top: 'bottom',
	bottom: 'top',
	left: 'right',
	right: 'left',
};

export function brnOppositeSide(side: BrnSide): BrnSide {
	return oppositeSides[side];
}

export function brnOppositeAlign(align: BrnAlign): BrnAlign {
	if (align === 'start') return 'end';
	if (align === 'end') return 'start';
	return 'center';
}

export function brnSideAxis(side: BrnSide): BrnAxis {
	return side === 'top' || side === 'bottom' ? 'y' : 'x';
}

export function brnAlignAxis(side: BrnSide): BrnAxis {
	return brnSideAxis(side) === 'y' ? 'x' : 'y';
}

export function brnLength(axis: BrnAxis): 'width' | 'height' {
	return axis === 'x' ? 'width' : 'height';
}

export function brnRectStart(rect: BrnRect, axis: BrnAxis): number {
	return axis === 'x' ? rect.x : rect.y;
}

export function brnRectEnd(rect: BrnRect, axis: BrnAxis): number {
	return brnRectStart(rect, axis) + rect[brnLength(axis)];
}

export function brnWithAxis(point: BrnPoint, axis: BrnAxis, value: number): BrnPoint {
	return axis === 'x' ? { x: value, y: point.y } : { x: point.x, y: value };
}

export function brnPointOn(point: BrnPoint, axis: BrnAxis): number {
	return axis === 'x' ? point.x : point.y;
}

export function brnFallbackPlacements(placement: BrnPlacement, flipSide: boolean, flipAlign: boolean): BrnPlacement[] {
	const opposite = brnOppositeSide(placement.side);
	const canFlipAlign = flipAlign && placement.align !== 'center';
	const otherAlign = brnOppositeAlign(placement.align);
	const fallbacks: BrnPlacement[] = [];
	if (canFlipAlign) fallbacks.push({ side: placement.side, align: otherAlign });
	if (flipSide) fallbacks.push({ side: opposite, align: placement.align });
	if (flipSide && canFlipAlign) fallbacks.push({ side: opposite, align: otherAlign });
	return fallbacks;
}

function alignDirection(placement: BrnPlacement, direction: BrnDirection): number {
	const mirrored = direction === 'rtl' && brnSideAxis(placement.side) === 'y';
	return mirrored ? -1 : 1;
}

export function brnPlaceAgainst(
	reference: BrnRect,
	floating: BrnSize,
	placement: BrnPlacement,
	direction: BrnDirection,
): BrnPoint {
	const centerX = reference.x + reference.width / 2 - floating.width / 2;
	const centerY = reference.y + reference.height / 2 - floating.height / 2;
	const base = sidePoint(reference, floating, placement.side, centerX, centerY);
	if (placement.align === 'center') return base;
	const axis = brnAlignAxis(placement.side);
	const length = brnLength(axis);
	const shift = reference[length] / 2 - floating[length] / 2;
	const towardEnd = placement.align === 'end' ? 1 : -1;
	return brnWithAxis(base, axis, brnPointOn(base, axis) + shift * towardEnd * alignDirection(placement, direction));
}

function sidePoint(reference: BrnRect, floating: BrnSize, side: BrnSide, centerX: number, centerY: number): BrnPoint {
	switch (side) {
		case 'top': {
			return { x: centerX, y: reference.y - floating.height };
		}
		case 'bottom': {
			return { x: centerX, y: reference.y + reference.height };
		}
		case 'left': {
			return { x: reference.x - floating.width, y: centerY };
		}
		case 'right': {
			return { x: reference.x + reference.width, y: centerY };
		}
	}
}

export function brnOffsetPoint(
	point: BrnPoint,
	placement: BrnPlacement,
	sideOffset: number,
	alignOffset: number,
	direction: BrnDirection,
): BrnPoint {
	const sideAxis = brnSideAxis(placement.side);
	const awayFromReference = placement.side === 'top' || placement.side === 'left' ? -1 : 1;
	const moved = brnWithAxis(point, sideAxis, brnPointOn(point, sideAxis) + sideOffset * awayFromReference);
	const alignAxis = brnAlignAxis(placement.side);
	const alignSign = placement.align === 'end' ? -1 : 1;
	const delta = alignOffset * alignSign * alignDirection(placement, direction);
	return brnWithAxis(moved, alignAxis, brnPointOn(moved, alignAxis) + delta);
}
