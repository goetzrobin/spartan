import {
	type ComputePositionReturn,
	type Middleware,
	type MiddlewareState,
	type Placement,
	type Platform,
	type Rect,
	arrow,
	flip,
	hide,
	limitShift,
	offset,
	platform,
	shift,
	size,
} from '@floating-ui/dom';
import type { BrnAlign, BrnAlignCollision, BrnPlacement, BrnSide, BrnSideCollision } from './brn-placement';

export interface BrnFloatOptions {
	readonly side: BrnSide;
	readonly align: BrnAlign;
	readonly sideOffset: number;
	readonly alignOffset: number;
	readonly collisionPadding: number;
	readonly sideCollision: BrnSideCollision;
	readonly alignCollision: BrnAlignCollision;
}

const placements: Readonly<Record<Placement, BrnPlacement>> = {
	top: { side: 'top', align: 'center' },
	'top-start': { side: 'top', align: 'start' },
	'top-end': { side: 'top', align: 'end' },
	right: { side: 'right', align: 'center' },
	'right-start': { side: 'right', align: 'start' },
	'right-end': { side: 'right', align: 'end' },
	bottom: { side: 'bottom', align: 'center' },
	'bottom-start': { side: 'bottom', align: 'start' },
	'bottom-end': { side: 'bottom', align: 'end' },
	left: { side: 'left', align: 'center' },
	'left-start': { side: 'left', align: 'start' },
	'left-end': { side: 'left', align: 'end' },
};

export function brnFloatPlacement({ side, align }: BrnPlacement): Placement {
	return align === 'center' ? side : `${side}-${align}`;
}

export function brnPlacementOf(placement: Placement): BrnPlacement {
	return placements[placement];
}

function clamp(value: number, max: number): number {
	return Math.min(Math.max(value, 0), Math.max(0, max));
}

export function brnTransformOrigin(
	side: BrnSide,
	rects: { readonly reference: Rect; readonly floating: Rect },
	x: number,
	y: number,
	sideOffset: number,
): string {
	const { reference, floating } = rects;
	const towardX = clamp(reference.x + reference.width / 2 - x, floating.width);
	const towardY = clamp(reference.y + reference.height / 2 - y, floating.height);
	switch (side) {
		case 'top': {
			return `${towardX}px ${floating.height + sideOffset}px`;
		}
		case 'bottom': {
			return `${towardX}px ${-sideOffset}px`;
		}
		case 'left': {
			return `${floating.width + sideOffset}px ${towardY}px`;
		}
		case 'right': {
			return `${-sideOffset}px ${towardY}px`;
		}
	}
}

function writeSizes(sideOffset: number) {
	return (state: MiddlewareState & { availableWidth: number; availableHeight: number }): void => {
		const style = state.elements.floating.style;
		const { side } = brnPlacementOf(state.placement);
		style.setProperty('--available-width', `${state.availableWidth}px`);
		style.setProperty('--available-height', `${state.availableHeight}px`);
		style.setProperty('--anchor-width', `${state.rects.reference.width}px`);
		style.setProperty('--anchor-height', `${state.rects.reference.height}px`);
		style.setProperty('--transform-origin', brnTransformOrigin(side, state.rects, state.x, state.y, sideOffset));
	};
}

const ARROW_PADDING = 5;

export function brnFloatMiddleware(options: BrnFloatOptions, arrowElement: HTMLElement | null = null): Middleware[] {
	const padding = options.collisionPadding;
	const flipSide = options.sideCollision === 'flip';
	const flipAlign = options.alignCollision === 'flip';
	return [
		offset({ mainAxis: options.sideOffset, alignmentAxis: options.alignOffset }),
		...(flipSide || flipAlign
			? [flip({ mainAxis: flipSide, crossAxis: flipAlign ? 'alignment' : false, padding })]
			: []),
		...(options.alignCollision === 'none'
			? []
			: [shift({ padding, limiter: limitShift({ offset: -Math.abs(options.alignOffset) }) })]),
		...(arrowElement === null ? [] : [arrow({ element: arrowElement, padding: ARROW_PADDING })]),
		size({ padding, apply: writeSizes(options.sideOffset) }),
		hide({ padding }),
	];
}

export function brnFloatPlatform(anchor: Element): Platform {
	return { ...platform, isRTL: () => getComputedStyle(anchor).direction === 'rtl' };
}

function round(value: number, ratio: number): string {
	return `${Math.round(value * ratio) / ratio}px`;
}

function applyArrow(arrowElement: HTMLElement, result: ComputePositionReturn, placement: BrnPlacement): void {
	const data = result.middlewareData.arrow;
	arrowElement.style.position = 'absolute';
	arrowElement.style.left = data?.x === undefined ? '' : `${data.x}px`;
	arrowElement.style.top = data?.y === undefined ? '' : `${data.y}px`;
	arrowElement.dataset['side'] = placement.side;
	arrowElement.dataset['align'] = placement.align;
	arrowElement.toggleAttribute('data-uncentered', (data?.centerOffset ?? 0) !== 0);
}

function commitPositionWhileHidden(floating: HTMLElement): void {
	void floating.offsetWidth;
}

export function brnApplyFloat(
	floating: HTMLElement,
	result: ComputePositionReturn,
	arrowElement: HTMLElement | null = null,
): BrnPlacement {
	const ratio = floating.ownerDocument.defaultView?.devicePixelRatio || 1;
	const placement = brnPlacementOf(result.placement);
	floating.style.position = result.strategy;
	floating.style.left = round(result.x, ratio);
	floating.style.top = round(result.y, ratio);
	floating.dataset['side'] = placement.side;
	floating.dataset['align'] = placement.align;
	const hidden = result.middlewareData.hide?.referenceHidden === true;
	if (!hidden && floating.hasAttribute('data-anchor-hidden')) commitPositionWhileHidden(floating);
	floating.toggleAttribute('data-anchor-hidden', hidden);
	if (arrowElement !== null) applyArrow(arrowElement, result, placement);
	return placement;
}
