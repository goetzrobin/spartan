import type { BrnPxPoint } from '@spartan-ng/brain/core/pure';
import {
	brnDrawerRestingProgress,
	brnDrawerSwipeMovement,
	brnDrawerSwipeProgress,
	brnDrawerSwiping,
} from './brn-drawer-derived';
import type { BrnDrawerContext, BrnDrawerState } from './brn-drawer-model';
import type { BrnDrawerSwipeAreaContext } from './brn-drawer-swipe-area';
import { type BrnDrawerSwipeAreaVisual, brnDrawerSwipeAreaVisual } from './brn-drawer-swipe-area-derived';
import type { BrnDrawerSwipeAreasState } from './brn-drawer-swipe-areas';

export type BrnDrawerSwipeDriver =
	| { readonly kind: 'none' }
	| { readonly kind: 'pressed' }
	| { readonly kind: 'popup' }
	| { readonly kind: 'area'; readonly visual: BrnDrawerSwipeAreaVisual };

const NONE: BrnDrawerSwipeDriver = { kind: 'none' };
const PRESSED: BrnDrawerSwipeDriver = { kind: 'pressed' };
const POPUP: BrnDrawerSwipeDriver = { kind: 'popup' };

function moves(visual: BrnDrawerSwipeAreaVisual | null): visual is BrnDrawerSwipeAreaVisual {
	return visual !== null;
}

export function brnDrawerSwipeDriver(
	state: BrnDrawerState,
	areas: BrnDrawerSwipeAreasState,
	areaContext: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeDriver {
	const visual = areas.gestures
		.map((gesture) => brnDrawerSwipeAreaVisual(gesture, areaContext))
		.filter(moves)
		.at(-1);
	if (visual !== undefined) {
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
): BrnPxPoint {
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
