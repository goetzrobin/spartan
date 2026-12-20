import type { ComputePositionReturn, Middleware, Placement } from '@floating-ui/dom';
import type { BrnPlacement, BrnSide } from './brn-placement';

export type BrnFloatMethod = 'transform' | 'adaptive-origin' | 'owned';

export type BrnFloatRootBoundary = 'viewport' | 'layoutViewport';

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

export function brnAdaptiveOrigin(sideOf: (placement: Placement) => BrnSide): Middleware {
	return {
		name: 'adaptiveOrigin',
		fn(state) {
			const floating = state.elements.floating;
			const window = floating.ownerDocument.defaultView;
			const duration = window === null ? '' : window.getComputedStyle(floating).transitionDuration;
			if (window === null || duration === NO_TRANSITION || duration === '') return { data: DEFAULT_SIDES };
			const viewport = viewportSize(window);
			const side = sideOf(state.placement);
			const sides: BrnFloatSides = { x: side === 'left' ? 'right' : 'left', y: side === 'top' ? 'bottom' : 'top' };
			return {
				x: side === 'left' ? viewport.width - (state.x + state.rects.floating.width) : state.x,
				y: side === 'top' ? viewport.height - (state.y + state.rects.floating.height) : state.y,
				data: sides,
			};
		},
	};
}

function round(value: number, ratio: number): string {
	return `${Math.round(value * ratio) / ratio}px`;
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

export function brnPlaceFloating(floating: HTMLElement, result: ComputePositionReturn, method: BrnFloatMethod): void {
	switch (method) {
		case 'transform': {
			placeByTransform(floating, result);
			return;
		}
		case 'adaptive-origin': {
			placeByOrigin(floating, result);
			return;
		}
		case 'owned': {
			floating.style.transform = '';
			floating.style.willChange = '';
			return;
		}
	}
}

export function brnApplyArrow(arrowElement: HTMLElement, result: ComputePositionReturn, placement: BrnPlacement): void {
	const data = result.middlewareData.arrow;
	arrowElement.style.position = 'absolute';
	arrowElement.style.left = data?.x === undefined ? '' : `${data.x}px`;
	arrowElement.style.top = data?.y === undefined ? '' : `${data.y}px`;
	arrowElement.dataset['side'] = placement.side;
	arrowElement.dataset['align'] = placement.align;
	arrowElement.toggleAttribute('data-uncentered', (data?.centerOffset ?? 0) !== 0);
}
