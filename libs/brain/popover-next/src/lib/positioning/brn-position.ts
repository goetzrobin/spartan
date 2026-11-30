import {
	type BrnAlign,
	type BrnDirection,
	type BrnPlacement,
	type BrnPoint,
	type BrnRect,
	type BrnSide,
	type BrnSize,
	brnAlignAxis,
	brnFallbackPlacements,
	brnLength,
	brnOffsetPoint,
	brnPlaceAgainst,
	brnPointOn,
	brnRectEnd,
	brnRectStart,
	brnWithAxis,
} from './brn-placement';

export type BrnSideCollision = 'flip' | 'none';
export type BrnAlignCollision = 'flip' | 'shift' | 'none';

export interface BrnArrowInput extends BrnSize {
	readonly padding: number;
}

export interface BrnPositionInput {
	readonly reference: BrnRect;
	readonly floating: BrnSize;
	readonly boundary: BrnRect;
	readonly side: BrnSide;
	readonly align: BrnAlign;
	readonly sideOffset: number;
	readonly alignOffset: number;
	readonly collisionPadding: number;
	readonly sideCollision: BrnSideCollision;
	readonly alignCollision: BrnAlignCollision;
	readonly direction: BrnDirection;
	readonly arrow: BrnArrowInput | 'none';
}

export interface BrnPosition {
	readonly x: number;
	readonly y: number;
	readonly side: BrnSide;
	readonly align: BrnAlign;
	readonly arrowOffset: number | 'none';
	readonly availableWidth: number;
	readonly availableHeight: number;
	readonly transformOrigin: BrnPoint;
	readonly anchorHidden: boolean;
}

interface Candidate {
	readonly placement: BrnPlacement;
	readonly point: BrnPoint;
	readonly mainOverflow: number;
	readonly crossOverflow: number;
}

function inset(rect: BrnRect, padding: number): BrnRect {
	return {
		x: rect.x + padding,
		y: rect.y + padding,
		width: Math.max(0, rect.width - padding * 2),
		height: Math.max(0, rect.height - padding * 2),
	};
}

function floatingRect(point: BrnPoint, floating: BrnSize): BrnRect {
	return { x: point.x, y: point.y, width: floating.width, height: floating.height };
}

function overflowOnSide(rect: BrnRect, area: BrnRect, side: BrnSide): number {
	switch (side) {
		case 'top': {
			return area.y - rect.y;
		}
		case 'bottom': {
			return rect.y + rect.height - (area.y + area.height);
		}
		case 'left': {
			return area.x - rect.x;
		}
		case 'right': {
			return rect.x + rect.width - (area.x + area.width);
		}
	}
}

function crossOverflow(rect: BrnRect, area: BrnRect, side: BrnSide): number {
	const axis = brnAlignAxis(side);
	const before = brnRectStart(area, axis) - brnRectStart(rect, axis);
	const after = brnRectEnd(rect, axis) - brnRectEnd(area, axis);
	return Math.max(0, before) + Math.max(0, after);
}

function candidate(input: BrnPositionInput, area: BrnRect, placement: BrnPlacement): Candidate {
	const placed = brnPlaceAgainst(input.reference, input.floating, placement, input.direction);
	const point = brnOffsetPoint(placed, placement, input.sideOffset, input.alignOffset, input.direction);
	const rect = floatingRect(point, input.floating);
	return {
		placement,
		point,
		mainOverflow: overflowOnSide(rect, area, placement.side),
		crossOverflow: input.alignCollision === 'flip' ? crossOverflow(rect, area, placement.side) : 0,
	};
}

function totalOverflow(entry: Candidate): number {
	return Math.max(0, entry.mainOverflow) + entry.crossOverflow;
}

function fitsEntirely(entry: Candidate): boolean {
	return entry.mainOverflow <= 0 && entry.crossOverflow <= 0;
}

function leastOverflow(first: Candidate, rest: readonly Candidate[]): Candidate {
	return rest.reduce((best, entry) => (totalOverflow(entry) < totalOverflow(best) ? entry : best), first);
}

function choose(initial: Candidate, fallbacks: readonly Candidate[]): Candidate {
	const all = [initial, ...fallbacks];
	const fits = all.find(fitsEntirely);
	if (fits !== undefined) return fits;
	const [firstFittingSide, ...otherFittingSides] = all.filter((entry) => entry.mainOverflow <= 0);
	if (firstFittingSide !== undefined) return leastOverflow(firstFittingSide, otherFittingSides);
	return leastOverflow(initial, fallbacks);
}

function clamp(min: number, value: number, max: number): number {
	return Math.min(Math.max(value, min), Math.max(min, max));
}

function shift(input: BrnPositionInput, area: BrnRect, chosen: Candidate): BrnPoint {
	if (input.alignCollision === 'none') return chosen.point;
	const axis = brnAlignAxis(chosen.placement.side);
	const length = input.floating[brnLength(axis)];
	const inArea = clamp(brnRectStart(area, axis), brnPointOn(chosen.point, axis), brnRectEnd(area, axis) - length);
	const touching = clamp(brnRectStart(input.reference, axis) - length, inArea, brnRectEnd(input.reference, axis));
	return brnWithAxis(chosen.point, axis, touching);
}

function arrowOffset(input: BrnPositionInput, side: BrnSide, point: BrnPoint): number | 'none' {
	if (input.arrow === 'none') return 'none';
	const axis = brnAlignAxis(side);
	const floatingLength = input.floating[brnLength(axis)];
	const arrowLength = input.arrow[brnLength(axis)];
	const referenceCenter = brnRectStart(input.reference, axis) + input.reference[brnLength(axis)] / 2;
	const center = referenceCenter - brnPointOn(point, axis) - arrowLength / 2;
	const padding = Math.min(input.arrow.padding, floatingLength / 2 - arrowLength / 2 - 1);
	return clamp(Math.max(0, padding), center, floatingLength - arrowLength - Math.max(0, padding));
}

function available(input: BrnPositionInput, area: BrnRect, side: BrnSide): BrnSize {
	const reference = input.reference;
	const gap = input.sideOffset;
	switch (side) {
		case 'top': {
			return { width: area.width, height: Math.max(0, reference.y - gap - area.y) };
		}
		case 'bottom': {
			return { width: area.width, height: Math.max(0, area.y + area.height - (reference.y + reference.height + gap)) };
		}
		case 'left': {
			return { width: Math.max(0, reference.x - gap - area.x), height: area.height };
		}
		case 'right': {
			return { width: Math.max(0, area.x + area.width - (reference.x + reference.width + gap)), height: area.height };
		}
	}
}

function transformOrigin(input: BrnPositionInput, side: BrnSide, point: BrnPoint): BrnPoint {
	const { reference, floating, sideOffset } = input;
	const towardX = clamp(0, reference.x + reference.width / 2 - point.x, floating.width);
	const towardY = clamp(0, reference.y + reference.height / 2 - point.y, floating.height);
	switch (side) {
		case 'top': {
			return { x: towardX, y: floating.height + sideOffset };
		}
		case 'bottom': {
			return { x: towardX, y: -sideOffset };
		}
		case 'left': {
			return { x: floating.width + sideOffset, y: towardY };
		}
		case 'right': {
			return { x: -sideOffset, y: towardY };
		}
	}
}

function hidden(reference: BrnRect, boundary: BrnRect): boolean {
	return (
		reference.x + reference.width <= boundary.x ||
		reference.y + reference.height <= boundary.y ||
		reference.x >= boundary.x + boundary.width ||
		reference.y >= boundary.y + boundary.height
	);
}

export function brnComputePosition(input: BrnPositionInput): BrnPosition {
	const area = inset(input.boundary, input.collisionPadding);
	const initial: BrnPlacement = { side: input.side, align: input.align };
	const fallbacks = brnFallbackPlacements(initial, input.sideCollision === 'flip', input.alignCollision === 'flip');
	const chosen = choose(
		candidate(input, area, initial),
		fallbacks.map((placement) => candidate(input, area, placement)),
	);
	const point = shift(input, area, chosen);
	const { side, align } = chosen.placement;
	const space = available(input, area, side);
	return {
		x: point.x,
		y: point.y,
		side,
		align,
		arrowOffset: arrowOffset(input, side, point),
		availableWidth: space.width,
		availableHeight: space.height,
		transformOrigin: transformOrigin(input, side, point),
		anchorHidden: hidden(input.reference, input.boundary),
	};
}
