import { type BrnPointerType, brnPx } from '@spartan-ng/brain/core/pure';
import type { BrnDrawerPoint } from './brn-drawer-gesture';
import { brnDrawerDisplacement } from './brn-drawer-gesture';
import type { BrnDrawerState, BrnDrawerSwipeDirection } from './brn-drawer-model';
import type {
	BrnDrawerSwipeAreaContext,
	BrnDrawerSwipeAreaKey,
	BrnDrawerSwipeAreaState,
} from './brn-drawer-swipe-area';
import {
	brnDrawerSwipeAreaClosedDistance,
	brnDrawerSwipeAreaPopupSize,
	brnDrawerSwipeHorizontal,
} from './brn-drawer-swipe-area-geometry';

export function brnDrawerSwipeAreaContextOf(state: BrnDrawerState, open: boolean): BrnDrawerSwipeAreaContext {
	return state.kind === 'destroyed'
		? { open, popupWidth: brnPx(0), popupHeight: brnPx(0) }
		: { open, popupWidth: state.layout.popupWidth, popupHeight: state.layout.popupHeight };
}

export function brnDrawerSwipeAreaSwiping(state: BrnDrawerSwipeAreaState, area: BrnDrawerSwipeAreaKey): boolean {
	return state.kind === 'swiping' && state.area === area;
}

export function brnDrawerSwipeAreaEnabled(disabled: boolean, open: boolean, swiping: boolean): boolean {
	return !disabled && (!open || swiping);
}

export type BrnDrawerPointerInput = Exclude<BrnPointerType, 'touch'>;

export function brnDrawerPointerInput(pointerType: string): BrnDrawerPointerInput {
	return pointerType === 'pen' ? 'pen' : 'mouse';
}

export interface BrnDrawerSwipeAreaVisual {
	readonly movement: BrnDrawerPoint;
	readonly progress: number;
}

export function brnDrawerOppositeDirection(direction: BrnDrawerSwipeDirection): BrnDrawerSwipeDirection {
	switch (direction) {
		case 'up': {
			return 'down';
		}
		case 'down': {
			return 'up';
		}
		case 'left': {
			return 'right';
		}
		case 'right': {
			return 'left';
		}
	}
}

function towardDismissal(direction: BrnDrawerSwipeDirection): number {
	return direction === 'down' || direction === 'right' ? -1 : 1;
}

export function brnDrawerSwipeAreaVisual(
	state: BrnDrawerSwipeAreaState,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaVisual | null {
	if (state.kind !== 'swiping' || !context.open || state.axis !== 'open-axis') {
		return null;
	}
	const closedOffset = brnDrawerSwipeAreaClosedDistance(
		state.closed,
		brnDrawerSwipeAreaPopupSize(state.direction, context),
	);
	if (closedOffset <= 0) {
		return null;
	}
	const displacement = Math.max(0, brnDrawerDisplacement(state.direction, state.offset.x, state.offset.y));
	const damped = displacement > closedOffset ? closedOffset + Math.sqrt(displacement - closedOffset) : displacement;
	const along = (closedOffset - damped) * towardDismissal(state.direction);
	return {
		movement: brnDrawerSwipeHorizontal(state.direction)
			? { x: brnPx(along), y: brnPx(0) }
			: { x: brnPx(0), y: brnPx(along) },
		progress: Math.min(Math.max(displacement / closedOffset, 0), 1),
	};
}
