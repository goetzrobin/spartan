import { type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';
import { BRN_DRAWER_NO_OFFSET, type BrnDrawerPoint, brnDrawerDisplacement } from './brn-drawer-gesture';
import type {
	BrnDrawerContext,
	BrnDrawerLayout,
	BrnDrawerLive,
	BrnDrawerSnapSelection,
	BrnDrawerState,
	BrnDrawerSwipeDirection,
} from './brn-drawer-model';
import { brnDrawerSnapFallback } from './brn-drawer-model';
import {
	type BrnDrawerResolvedSnapPoint,
	type BrnDrawerSnapPoint,
	brnDrawerActiveSnapPoint,
	brnDrawerResolveSnapPoints,
	brnDrawerSnapPointSwipeMovement,
} from './brn-drawer-snap-points';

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

export type BrnDrawerDragging = Extract<BrnDrawerLive, { readonly kind: 'drifting' | 'swiping' }>;

export function brnDrawerSwiping(state: BrnDrawerState): state is BrnDrawerDragging {
	return state.kind === 'swiping' || state.kind === 'drifting';
}

export function brnDrawerSwipeMovement(state: BrnDrawerState, context: BrnDrawerContext): BrnDrawerPoint {
	if (!brnDrawerSwiping(state) && state.kind !== 'dismissing' && state.kind !== 'dismissed') {
		return BRN_DRAWER_NO_OFFSET;
	}
	const vertical = context.swipeDirection === 'down' || context.swipeDirection === 'up';
	if (!vertical || context.snapPoints.length === 0 || !brnDrawerSwiping(state)) {
		return state.offset;
	}
	const base = brnDrawerActiveResolved(state, context)?.offset ?? 0;
	const sign = context.swipeDirection === 'down' ? 1 : -1;
	const movement = brnDrawerSnapPointSwipeMovement(base, sign * state.offset.y);
	return { x: state.offset.x, y: brnPx(sign * movement) };
}

export interface BrnDrawerSnapPointRange {
	readonly minOffset: BrnPx;
	readonly range: BrnPx;
}

function clampUnit(value: number): number {
	return Math.min(Math.max(value, 0), 1);
}

export function brnDrawerSnapPointRange(
	live: BrnDrawerLive,
	context: BrnDrawerContext,
): BrnDrawerSnapPointRange | null {
	const vertical = context.swipeDirection === 'down' || context.swipeDirection === 'up';
	const offsets = (brnDrawerResolvedSnapPoints(live.layout, context) ?? []).map((point) => point.offset);
	const [minOffset, nextOffset] = offsets.sort((a, b) => a - b);
	if (!vertical || context.snapPoints.length < 2 || minOffset === undefined || nextOffset === undefined) {
		return null;
	}
	return { minOffset, range: brnPx(nextOffset - minOffset) };
}

export function brnDrawerRestingProgress(state: BrnDrawerState, context: BrnDrawerContext): number {
	if (state.kind !== 'resting' && state.kind !== 'pressed') {
		return 0;
	}
	const range = brnDrawerSnapPointRange(state, context);
	const active = brnDrawerActiveResolved(state, context);
	return range === null || active === null ? 0 : clampUnit((active.offset - range.minOffset) / range.range);
}

function snapPointSwipeProgress(live: BrnDrawerDragging, context: BrnDrawerContext): number | null {
	const range = brnDrawerSnapPointRange(live, context);
	if (range === null || live.layout.popupHeight <= 0) {
		return null;
	}
	const base = brnDrawerActiveResolved(live, context)?.offset ?? range.minOffset;
	const offset = Math.min(Math.max(base + live.offset.y, 0), live.layout.popupHeight);
	return clampUnit((offset - range.minOffset) / range.range);
}

function progressDirection(state: BrnDrawerDragging, context: BrnDrawerContext): BrnDrawerSwipeDirection | null {
	const vertical = context.swipeDirection === 'down' || context.swipeDirection === 'up';
	if (!vertical || context.snapPoints.length === 0) return context.swipeDirection;
	return state.kind === 'swiping' ? state.toward : null;
}

export function brnDrawerSwipeProgress(state: BrnDrawerState, context: BrnDrawerContext): number {
	if (state.kind === 'destroyed') {
		return 0;
	}
	const size = brnDrawerSwipeSize(state.layout, context);
	if (size <= 0 || !brnDrawerSwiping(state)) {
		return 0;
	}
	const snapped = snapPointSwipeProgress(state, context);
	if (snapped !== null) {
		return snapped;
	}
	const toward = progressDirection(state, context);
	return toward === null ? 0 : clampUnit(brnDrawerDisplacement(toward, state.offset.x, state.offset.y) / size);
}

export function brnDrawerRelayedSwipeProgress(
	state: BrnDrawerState,
	context: BrnDrawerContext,
	nested: number,
): number {
	return brnDrawerSwiping(state) ? brnDrawerSwipeProgress(state, context) : nested;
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
			return offset ?? brnPx(0);
		}
		case 'up': {
			return offset === null ? brnPx(0) : brnPx(-offset);
		}
		case 'left':
		case 'right': {
			return brnPx(0);
		}
	}
}

export function brnDrawerSwipeEnabled(open: boolean, nestedOpenCount: number): boolean {
	return open && nestedOpenCount === 0;
}

export function brnDrawerPopupHeight(state: BrnDrawerState): number {
	return state.kind === 'destroyed' ? 0 : state.layout.popupHeight;
}

export function brnDrawerMeasuredHeight(state: BrnDrawerState, ending: boolean): number | null {
	if (state.kind === 'destroyed' || state.layout.popupHeight <= 0) {
		return null;
	}
	switch (state.height.kind) {
		case 'measured': {
			return ending ? state.layout.popupHeight : null;
		}
		case 'pin-pending':
		case 'pinned': {
			return state.layout.popupHeight;
		}
	}
}

export function brnDrawerSwipingWithProgress(state: BrnDrawerState): boolean {
	return brnDrawerSwiping(state) && state.parentReport === 'reported';
}
