import {
	type ComputePositionReturn,
	type Middleware,
	type MiddlewareState,
	type Placement,
	type Platform,
	arrow,
	flip,
	hide,
	limitShift,
	offset,
	platform,
	shift,
	size,
} from '@floating-ui/dom';
import { type BrnPx, brnPx } from '@spartan-ng/brain/core';
import type {
	BrnAlign,
	BrnAlignCollision,
	BrnFallbackAxisSide,
	BrnOffset,
	BrnPlacement,
	BrnSide,
	BrnSideCollision,
} from './brn-placement';

export interface BrnFloatOptions {
	readonly side: BrnSide;
	readonly align: BrnAlign;
	readonly sideOffset: BrnOffset;
	readonly alignOffset: BrnOffset;
	readonly collisionPadding: BrnPx;
	readonly sideCollision: BrnSideCollision;
	readonly alignCollision: BrnAlignCollision;
	readonly fallbackAxisSide: BrnFallbackAxisSide;
	readonly arrowPadding: BrnPx;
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

const SUBPIXEL_SHIFT = 1;

function isVertical(side: BrnSide): boolean {
	switch (side) {
		case 'top':
		case 'bottom': {
			return true;
		}
		case 'left':
		case 'right': {
			return false;
		}
	}
}

function alignedOrigin(align: Exclude<BrnAlign, 'center'>, flipsWithRtl: boolean): string {
	switch (align) {
		case 'start': {
			return flipsWithRtl ? '100%' : '0%';
		}
		case 'end': {
			return flipsWithRtl ? '0%' : '100%';
		}
	}
}

function arrowLength(arrowElement: HTMLElement, vertical: boolean): number {
	return vertical ? arrowElement.clientWidth : arrowElement.clientHeight;
}

function crossOrigin(state: MiddlewareState, arrowElement: HTMLElement | null, rtl: boolean): string {
	const { side, align } = brnPlacementOf(state.placement);
	const vertical = isVertical(side);
	const shifted = (vertical ? state.middlewareData.shift?.x : state.middlewareData.shift?.y) ?? 0;
	if (arrowElement === null && align !== 'center' && Math.abs(shifted) <= SUBPIXEL_SHIFT) {
		return alignedOrigin(align, vertical && rtl);
	}
	const arrowOffset = (vertical ? state.middlewareData.arrow?.x : state.middlewareData.arrow?.y) ?? 0;
	const arrowSize = arrowElement === null ? 0 : arrowLength(arrowElement, vertical);
	return `${arrowOffset + arrowSize / 2}px`;
}

function sideOrigin(state: MiddlewareState, sideOffset: number, crossAxisShift: boolean): string {
	const { side } = brnPlacementOf(state.placement);
	const shiftedOver = Math.abs(state.middlewareData.shift?.y ?? 0) > sideOffset;
	if (crossAxisShift && isVertical(side) && shiftedOver) {
		const { reference } = state.rects;
		return `${reference.y + reference.height / 2 - state.y}px`;
	}
	switch (side) {
		case 'top':
		case 'left': {
			return `calc(100% + ${sideOffset}px)`;
		}
		case 'bottom':
		case 'right': {
			return `${-sideOffset}px`;
		}
	}
}

export function brnResolveOffset(name: string, offset: BrnOffset, state: MiddlewareState): BrnPx {
	if (typeof offset === 'number') return brnPx(offset);
	const placement = brnPlacementOf(state.placement);
	const { reference, floating } = state.rects;
	const value = offset({
		side: placement.side,
		align: placement.align,
		anchor: { width: reference.width, height: reference.height },
		positioner: { width: floating.width, height: floating.height },
	});
	if (!Number.isFinite(value)) {
		throw new Error(`BrnPopover: the ${name} function must return a number of pixels, got ${String(value)}.`);
	}
	return brnPx(value);
}

export function brnTransformOrigin(
	state: MiddlewareState,
	options: BrnFloatOptions,
	arrowElement: HTMLElement | null,
	rtl: boolean,
): string {
	const cross = crossOrigin(state, arrowElement, rtl);
	const along = sideOrigin(
		state,
		brnResolveOffset('sideOffset', options.sideOffset, state),
		options.sideCollision === 'shift',
	);
	return isVertical(brnPlacementOf(state.placement).side) ? `${cross} ${along}` : `${along} ${cross}`;
}

function transformOrigin(options: BrnFloatOptions, arrowElement: HTMLElement | null): Middleware {
	return {
		name: 'transformOrigin',
		async fn(state) {
			const floating = state.elements.floating;
			const rtl = (await state.platform.isRTL?.(floating)) === true;
			floating.style.setProperty('--transform-origin', brnTransformOrigin(state, options, arrowElement, rtl));
			return {};
		},
	};
}

function writeSizes() {
	return (state: MiddlewareState & { availableWidth: number; availableHeight: number }): void => {
		const style = state.elements.floating.style;
		style.setProperty('--available-width', `${state.availableWidth}px`);
		style.setProperty('--available-height', `${state.availableHeight}px`);
		style.setProperty('--anchor-width', `${state.rects.reference.width}px`);
		style.setProperty('--anchor-height', `${state.rects.reference.height}px`);
	};
}

function shiftsFirst(options: BrnFloatOptions): boolean {
	return options.sideCollision === 'shift' || options.alignCollision === 'shift' || options.align === 'center';
}

export type BrnFloatMethod = 'transform' | 'adaptive-origin';

export interface BrnFloatSides {
	readonly x: 'left' | 'right';
	readonly y: 'top' | 'bottom';
}

const DEFAULT_SIDES: BrnFloatSides = { x: 'left', y: 'top' };
const NO_TRANSITION = '0s';
const WILL_CHANGE_RATIO = 1.5;

function viewportSize(window: Window): { readonly width: number; readonly height: number } {
	const visual = window.visualViewport;
	if (visual !== null) return { width: visual.width, height: visual.height };
	const root = window.document.documentElement;
	return { width: root.clientWidth, height: root.clientHeight };
}

function adaptiveOrigin(): Middleware {
	return {
		name: 'adaptiveOrigin',
		fn(state) {
			const floating = state.elements.floating;
			const window = floating.ownerDocument.defaultView;
			const duration = window === null ? '' : window.getComputedStyle(floating).transitionDuration;
			if (window === null || duration === NO_TRANSITION || duration === '') return { data: DEFAULT_SIDES };
			const viewport = viewportSize(window);
			const { side } = brnPlacementOf(state.placement);
			const sides: BrnFloatSides = { x: side === 'left' ? 'right' : 'left', y: side === 'top' ? 'bottom' : 'top' };
			return {
				x: side === 'left' ? viewport.width - (state.x + state.rects.floating.width) : state.x,
				y: side === 'top' ? viewport.height - (state.y + state.rects.floating.height) : state.y,
				data: sides,
			};
		},
	};
}

export function brnFloatMiddleware(
	options: BrnFloatOptions,
	arrowElement: HTMLElement | null = null,
	method: BrnFloatMethod = 'transform',
): Middleware[] {
	const padding = options.collisionPadding;
	const flipSide = options.sideCollision === 'flip';
	const flipAlign = options.alignCollision === 'flip';
	const shiftSide = options.sideCollision === 'shift';
	const flipping =
		flipSide || flipAlign
			? [
					flip({
						mainAxis: flipSide,
						crossAxis: flipAlign ? 'alignment' : false,
						fallbackAxisSideDirection: options.fallbackAxisSide,
						padding,
					}),
				]
			: [];
	const shifting =
		options.alignCollision === 'none' && !shiftSide
			? []
			: [
					shift({
						padding,
						mainAxis: options.alignCollision !== 'none',
						crossAxis: shiftSide,
						limiter: limitShift({
							offset: (state) => -Math.abs(brnResolveOffset('alignOffset', options.alignOffset, state)),
						}),
					}),
				];
	return [
		offset((state) => {
			const alignOffset = brnResolveOffset('alignOffset', options.alignOffset, state);
			return {
				mainAxis: brnResolveOffset('sideOffset', options.sideOffset, state),
				crossAxis: alignOffset,
				alignmentAxis: alignOffset,
			};
		}),
		...(shiftsFirst(options) ? [...shifting, ...flipping] : [...flipping, ...shifting]),
		size({ padding, apply: writeSizes() }),
		arrow((state) => ({
			element: arrowElement ?? state.elements.floating.ownerDocument.createElement('div'),
			padding: arrowElement === null ? 0 : options.arrowPadding,
		})),
		transformOrigin(options, arrowElement),
		hide({ padding }),
		...(method === 'adaptive-origin' ? [adaptiveOrigin()] : []),
	];
}

function isRtl(element: Element): boolean {
	return getComputedStyle(element).direction === 'rtl';
}

export function brnFloatPlatform(anchor: Element): Platform {
	return { ...platform, isRTL: (element) => isRtl(element) || isRtl(anchor) };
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

function placeByTransform(floating: HTMLElement, result: ComputePositionReturn): void {
	const ratio = floating.ownerDocument.defaultView?.devicePixelRatio || 1;
	const style = floating.style;
	style.position = result.strategy;
	style.left = '0px';
	style.top = '0px';
	style.right = '';
	style.bottom = '';
	style.transform = `translate(${round(result.x, ratio)}, ${round(result.y, ratio)})`;
	style.willChange = ratio >= WILL_CHANGE_RATIO ? 'transform' : '';
}

function adaptiveSides(result: ComputePositionReturn): BrnFloatSides {
	const data: unknown = result.middlewareData['adaptiveOrigin'];
	return typeof data === 'object' && data !== null && 'x' in data && 'y' in data
		? (data as BrnFloatSides)
		: DEFAULT_SIDES;
}

function placeByOrigin(floating: HTMLElement, result: ComputePositionReturn): void {
	const sides = adaptiveSides(result);
	const style = floating.style;
	style.position = result.strategy;
	style.transform = '';
	style.willChange = '';
	style.left = sides.x === 'left' ? `${result.x}px` : '';
	style.right = sides.x === 'right' ? `${result.x}px` : '';
	style.top = sides.y === 'top' ? `${result.y}px` : '';
	style.bottom = sides.y === 'bottom' ? `${result.y}px` : '';
}

function place(floating: HTMLElement, result: ComputePositionReturn, method: BrnFloatMethod): void {
	switch (method) {
		case 'transform': {
			placeByTransform(floating, result);
			return;
		}
		case 'adaptive-origin': {
			placeByOrigin(floating, result);
			return;
		}
	}
}

export function brnApplyFloat(
	floating: HTMLElement,
	result: ComputePositionReturn,
	arrowElement: HTMLElement | null = null,
	popup: HTMLElement | null = null,
	method: BrnFloatMethod = 'transform',
): BrnPlacement {
	const placement = brnPlacementOf(result.placement);
	place(floating, result, method);
	for (const element of popup === null ? [floating] : [floating, popup]) {
		element.dataset['side'] = placement.side;
		element.dataset['align'] = placement.align;
	}
	const hidden = result.middlewareData.hide?.referenceHidden === true;
	if (!hidden && floating.hasAttribute('data-anchor-hidden')) commitPositionWhileHidden(floating);
	floating.toggleAttribute('data-anchor-hidden', hidden);
	if (arrowElement !== null) applyArrow(arrowElement, result, placement);
	return placement;
}
