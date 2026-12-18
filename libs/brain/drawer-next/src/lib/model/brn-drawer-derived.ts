import type { BrnPx } from '@spartan-ng/brain/core';
import { type BrnDrawerPoint, brnDrawerDisplacement } from './brn-drawer-gesture';
import type {
	BrnDrawerContext,
	BrnDrawerLayout,
	BrnDrawerLive,
	BrnDrawerSnapSelection,
	BrnDrawerState,
} from './brn-drawer-model';
import { brnDrawerSnapFallback } from './brn-drawer-model';
import { BRN_DRAWER_ZERO, brnDrawerPixels } from './brn-drawer-pixels';
import {
	type BrnDrawerResolvedSnapPoint,
	type BrnDrawerSnapPoint,
	brnDrawerActiveSnapPoint,
	brnDrawerResolveSnapPoints,
	brnDrawerSnapPointSwipeMovement,
} from './brn-drawer-snap-points';

const STILL: BrnDrawerPoint = { x: BRN_DRAWER_ZERO, y: BRN_DRAWER_ZERO };

export function brnDrawerSwipeSize(layout: BrnDrawerLayout, context: BrnDrawerContext): BrnPx {
	return context.swipeDirection === 'left' || context.swipeDirection === 'right'
		? layout.popupWidth
		: layout.popupHeight;
}

export function brnDrawerSelectedSnapPoint(
	snap: BrnDrawerSnapSelection,
	context: BrnDrawerContext,
): BrnDrawerSnapPoint | null {
	return brnDrawerSnapFallback(snap, context).value;
}

export function brnDrawerResolvedSnapPoints(
	layout: BrnDrawerLayout,
	context: BrnDrawerContext,
): readonly BrnDrawerResolvedSnapPoint[] | null {
	return context.snapPoints.length === 0 ? null : brnDrawerResolveSnapPoints(context.snapPoints, layout);
}

export function brnDrawerActiveResolved(
	live: BrnDrawerLive,
	context: BrnDrawerContext,
): BrnDrawerResolvedSnapPoint | null {
	const resolved = brnDrawerResolvedSnapPoints(live.layout, context);
	return resolved === null
		? null
		: brnDrawerActiveSnapPoint(brnDrawerSelectedSnapPoint(live.snap, context), resolved, live.layout);
}

export function brnDrawerSnapPointOffset(state: BrnDrawerState, context: BrnDrawerContext): BrnPx | null {
	return state.kind === 'destroyed' ? null : (brnDrawerActiveResolved(state, context)?.offset ?? null);
}

export function brnDrawerSwiping(state: BrnDrawerState): boolean {
	return state.kind === 'swiping';
}

export function brnDrawerSwipeMovement(state: BrnDrawerState, context: BrnDrawerContext): BrnDrawerPoint {
	if (state.kind !== 'swiping' && state.kind !== 'dismissing' && state.kind !== 'dismissed') {
		return STILL;
	}
	const vertical = context.swipeDirection === 'down' || context.swipeDirection === 'up';
	const active = brnDrawerActiveResolved(state, context);
	if (!vertical || active === null) {
		return state.offset;
	}
	const sign = context.swipeDirection === 'down' ? 1 : -1;
	const movement = brnDrawerSnapPointSwipeMovement(active.offset, sign * state.offset.y);
	return { x: state.offset.x, y: brnDrawerPixels(sign * movement) };
}

export function brnDrawerSwipeProgress(state: BrnDrawerState, context: BrnDrawerContext): number {
	if (state.kind === 'destroyed') {
		return 0;
	}
	const size = brnDrawerSwipeSize(state.layout, context);
	if (size <= 0 || !brnDrawerSwiping(state)) {
		return 0;
	}
	const movement = brnDrawerSwipeMovement(state, context);
	const along = brnDrawerDisplacement(context.swipeDirection, movement.x, movement.y);
	const base = brnDrawerActiveResolved(state, context)?.offset ?? 0;
	return Math.min(Math.max((base + along) / size, 0), 1);
}

export function brnDrawerSwipeDismissed(state: BrnDrawerState): boolean {
	return state.kind === 'dismissing' || state.kind === 'dismissed';
}

export function brnDrawerSwipeStrength(state: BrnDrawerState): number {
	return state.kind === 'dismissing' || state.kind === 'dismissed' ? (state.scalar ?? 1) : 1;
}

export function brnDrawerSignedSnapPointOffset(state: BrnDrawerState, context: BrnDrawerContext): BrnPx {
	const offset = brnDrawerSnapPointOffset(state, context);
	switch (context.swipeDirection) {
		case 'down': {
			return offset ?? BRN_DRAWER_ZERO;
		}
		case 'up': {
			return offset === null ? BRN_DRAWER_ZERO : brnDrawerPixels(-offset);
		}
		case 'left':
		case 'right': {
			return BRN_DRAWER_ZERO;
		}
	}
}

export function brnDrawerSwipeEnabled(open: boolean, nestedOpenCount: number): boolean {
	return open && nestedOpenCount === 0;
}
