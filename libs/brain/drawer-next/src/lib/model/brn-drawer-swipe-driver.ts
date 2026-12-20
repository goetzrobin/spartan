import {
	brnDrawerRestingProgress,
	brnDrawerSwipeMovement,
	brnDrawerSwipeProgress,
	brnDrawerSwiping,
} from './brn-drawer-derived';
import type { BrnDrawerPoint } from './brn-drawer-gesture';
import type { BrnDrawerContext, BrnDrawerState } from './brn-drawer-model';
import type { BrnDrawerSwipeAreaContext, BrnDrawerSwipeAreaState } from './brn-drawer-swipe-area';
import { type BrnDrawerSwipeAreaVisual, brnDrawerSwipeAreaVisual } from './brn-drawer-swipe-area-derived';

export type BrnDrawerSwipeDriver =
	| { readonly kind: 'none' }
	| { readonly kind: 'pressed' }
	| { readonly kind: 'popup' }
	| { readonly kind: 'area'; readonly visual: BrnDrawerSwipeAreaVisual };

const NONE: BrnDrawerSwipeDriver = { kind: 'none' };
const PRESSED: BrnDrawerSwipeDriver = { kind: 'pressed' };
const POPUP: BrnDrawerSwipeDriver = { kind: 'popup' };

export function brnDrawerSwipeDriver(
	state: BrnDrawerState,
	area: BrnDrawerSwipeAreaState,
	areaContext: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeDriver {
	const visual = brnDrawerSwipeAreaVisual(area, areaContext);
	if (visual !== null) {
		return { kind: 'area', visual };
	}
	if (brnDrawerSwiping(state)) return POPUP;
	return state.kind === 'pressed' ? PRESSED : NONE;
}

export function brnDrawerDriverSwiping(driver: BrnDrawerSwipeDriver): boolean {
	switch (driver.kind) {
		case 'none': {
			return false;
		}
		case 'pressed':
		case 'popup':
		case 'area': {
			return true;
		}
	}
}

export function brnDrawerDriverHoldsTransition(driver: BrnDrawerSwipeDriver): boolean {
	switch (driver.kind) {
		case 'area': {
			return true;
		}
		case 'none':
		case 'pressed':
		case 'popup': {
			return false;
		}
	}
}

export function brnDrawerDriverMovement(
	driver: BrnDrawerSwipeDriver,
	state: BrnDrawerState,
	context: BrnDrawerContext,
): BrnDrawerPoint {
	switch (driver.kind) {
		case 'area': {
			return driver.visual.movement;
		}
		case 'none':
		case 'pressed':
		case 'popup': {
			return brnDrawerSwipeMovement(state, context);
		}
	}
}

export function brnDrawerDriverOpenProgress(
	driver: BrnDrawerSwipeDriver,
	state: BrnDrawerState,
	context: BrnDrawerContext,
	active: boolean,
): number {
	switch (driver.kind) {
		case 'area': {
			return driver.visual.progress;
		}
		case 'none':
		case 'pressed': {
			return active ? brnDrawerRestingProgress(state, context) : 0;
		}
		case 'popup': {
			return brnDrawerSwipeProgress(state, context);
		}
	}
}

export function brnDrawerDriverBackdropProgress(
	driver: BrnDrawerSwipeDriver,
	state: BrnDrawerState,
	context: BrnDrawerContext,
	active: boolean,
): number {
	switch (driver.kind) {
		case 'area': {
			return 1 - driver.visual.progress;
		}
		case 'none':
		case 'pressed': {
			return active ? brnDrawerRestingProgress(state, context) : 0;
		}
		case 'popup': {
			return brnDrawerSwipeProgress(state, context);
		}
	}
}
