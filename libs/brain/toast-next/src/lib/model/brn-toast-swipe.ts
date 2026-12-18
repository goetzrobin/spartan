import type { BrnActivationDirection } from '@spartan-ng/brain/core';
import {
	BRN_TOAST_MIN_DRAG,
	BRN_TOAST_SWIPE_THRESHOLD,
	type BrnToastPoint,
	type BrnToastSwipeAxis,
	brnToastCancelBaseline,
	brnToastCancelsReverse,
	brnToastCandidate,
	brnToastDamped,
	brnToastDismissDirection,
	brnToastDisplacement,
	brnToastPoint,
} from './brn-toast-swipe-geometry';

export interface BrnToastTransform {
	readonly origin: BrnToastPoint;
	readonly scale: number;
}

export type BrnToastSwipePhase = 'pressed' | 'moving' | 'swiping';

export interface BrnToastSwipeTracking {
	readonly kind: 'tracking';
	readonly pointerId: number;
	readonly phase: BrnToastSwipePhase;
	readonly start: BrnToastPoint;
	readonly baseline: BrnToastPoint;
	readonly initial: BrnToastTransform;
	readonly drag: BrnToastPoint;
	readonly locked: BrnToastSwipeAxis | null;
	readonly intended: BrnActivationDirection | null;
	readonly maxDisplacement: number;
	readonly cancelled: boolean;
	readonly direction: BrnActivationDirection | null;
}

export type BrnToastSwipeState =
	| { readonly kind: 'idle' }
	| BrnToastSwipeTracking
	| { readonly kind: 'dismissed'; readonly direction: BrnActivationDirection; readonly movement: BrnToastPoint };

export type BrnToastSwipeEvent =
	| {
			readonly type: 'pointer-pressed';
			readonly pointerId: number;
			readonly point: BrnToastPoint;
			readonly transform: BrnToastTransform;
	  }
	| {
			readonly type: 'pointer-moved';
			readonly pointerId: number;
			readonly point: BrnToastPoint;
			readonly movement: BrnToastPoint;
	  }
	| { readonly type: 'pointer-released'; readonly pointerId: number }
	| { readonly type: 'pointer-cancelled'; readonly pointerId: number }
	| { readonly type: 'toast-restarted' };

export type BrnToastSwipeOutsideEvent = never;

export type BrnToastSwipeCommand = { readonly type: 'dismiss' };

export interface BrnToastSwipeContext {
	readonly directions: readonly BrnActivationDirection[];
}

export interface BrnToastSwipeStep {
	readonly state: BrnToastSwipeState;
	readonly commands: readonly BrnToastSwipeCommand[];
}

export const BRN_TOAST_SWIPE_IDLE: BrnToastSwipeState = { kind: 'idle' };

function unchanged(state: BrnToastSwipeState): BrnToastSwipeStep {
	return { state, commands: [] };
}

function pressed(event: Extract<BrnToastSwipeEvent, { type: 'pointer-pressed' }>): BrnToastSwipeStep {
	return {
		state: {
			kind: 'tracking',
			pointerId: event.pointerId,
			phase: 'pressed',
			start: event.point,
			baseline: event.point,
			initial: event.transform,
			drag: event.transform.origin,
			locked: null,
			intended: null,
			maxDisplacement: 0,
			cancelled: false,
			direction: null,
		},
		commands: [],
	};
}

function aimed(
	tracking: BrnToastSwipeTracking,
	directions: readonly BrnActivationDirection[],
	delta: BrnToastPoint,
	cancelDelta: BrnToastPoint,
	locked: BrnToastSwipeAxis | null,
): Pick<BrnToastSwipeTracking, 'intended' | 'maxDisplacement' | 'cancelled' | 'direction'> {
	const kept = {
		intended: tracking.intended,
		maxDisplacement: tracking.maxDisplacement,
		cancelled: tracking.cancelled,
		direction: tracking.direction,
	};
	if (tracking.intended === null) {
		const candidate = brnToastCandidate(locked, delta.x, delta.y);
		if (candidate === null || !directions.includes(candidate)) return kept;
		return {
			...kept,
			intended: candidate,
			maxDisplacement: brnToastDisplacement(candidate, delta.x, delta.y),
			direction: candidate,
		};
	}
	const current = brnToastDisplacement(tracking.intended, cancelDelta.x, cancelDelta.y);
	if (current > BRN_TOAST_SWIPE_THRESHOLD) return { ...kept, cancelled: false, direction: tracking.intended };
	if (brnToastCancelsReverse(directions, tracking.maxDisplacement, current)) return { ...kept, cancelled: true };
	return kept;
}

function moved(
	tracking: BrnToastSwipeTracking,
	event: Extract<BrnToastSwipeEvent, { type: 'pointer-moved' }>,
	context: BrnToastSwipeContext,
): BrnToastSwipeStep {
	const directions = context.directions;
	const start = tracking.phase === 'pressed' ? event.point : tracking.start;
	const baseline = brnToastCancelBaseline(tracking.baseline, event.point, event.movement);
	const delta = brnToastPoint(event.point.x - start.x, event.point.y - start.y);
	const cancelDelta = brnToastPoint(event.point.x - baseline.x, event.point.y - baseline.y);
	const horizontal = directions.includes('left') || directions.includes('right');
	const vertical = directions.includes('up') || directions.includes('down');
	const becomesReal = tracking.phase !== 'swiping' && Math.hypot(delta.x, delta.y) >= BRN_TOAST_MIN_DRAG;
	const axis: BrnToastSwipeAxis = Math.abs(delta.x) > Math.abs(delta.y) ? 'horizontal' : 'vertical';
	const locked = becomesReal && horizontal && vertical ? axis : tracking.locked;
	const damped = brnToastDamped(delta.x, delta.y, directions);
	const origin = tracking.initial.origin;
	const drag = brnToastPoint(
		origin.x + (locked !== 'vertical' && horizontal ? damped.x : 0),
		origin.y + (locked !== 'horizontal' && vertical ? damped.y : 0),
	);
	const phase: BrnToastSwipePhase = becomesReal || tracking.phase === 'swiping' ? 'swiping' : 'moving';
	return {
		state: {
			...tracking,
			...aimed(tracking, directions, delta, cancelDelta, locked),
			phase,
			start,
			baseline,
			locked,
			drag,
		},
		commands: [],
	};
}

function released(tracking: BrnToastSwipeTracking, context: BrnToastSwipeContext): BrnToastSwipeStep {
	const movement = brnToastPoint(
		tracking.drag.x - tracking.initial.origin.x,
		tracking.drag.y - tracking.initial.origin.y,
	);
	const direction = tracking.cancelled ? null : brnToastDismissDirection(context.directions, movement.x, movement.y);
	if (direction === null) return unchanged(BRN_TOAST_SWIPE_IDLE);
	return { state: { kind: 'dismissed', direction, movement }, commands: [{ type: 'dismiss' }] };
}

function tracked(
	tracking: BrnToastSwipeTracking,
	event: BrnToastSwipeEvent,
	context: BrnToastSwipeContext,
): BrnToastSwipeStep {
	switch (event.type) {
		case 'pointer-pressed': {
			return pressed(event);
		}
		case 'pointer-moved': {
			return event.pointerId === tracking.pointerId ? moved(tracking, event, context) : unchanged(tracking);
		}
		case 'pointer-released': {
			return event.pointerId === tracking.pointerId ? released(tracking, context) : unchanged(tracking);
		}
		case 'pointer-cancelled': {
			return event.pointerId === tracking.pointerId ? unchanged(BRN_TOAST_SWIPE_IDLE) : unchanged(tracking);
		}
		case 'toast-restarted': {
			return unchanged(BRN_TOAST_SWIPE_IDLE);
		}
	}
}

export function brnToastSwipeUpdate(
	state: BrnToastSwipeState,
	event: BrnToastSwipeEvent,
	context: BrnToastSwipeContext,
): BrnToastSwipeStep {
	switch (state.kind) {
		case 'tracking': {
			return tracked(state, event, context);
		}
		case 'idle': {
			return event.type === 'pointer-pressed' ? pressed(event) : unchanged(state);
		}
		case 'dismissed': {
			return event.type === 'toast-restarted' ? unchanged(BRN_TOAST_SWIPE_IDLE) : unchanged(state);
		}
	}
}
