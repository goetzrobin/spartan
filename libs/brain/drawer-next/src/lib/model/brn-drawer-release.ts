import type { BrnActivationDirection, BrnPx } from '@spartan-ng/brain/core/pure';
import { type BrnDrawerReleaseMotion, brnDrawerDisplacement } from './brn-drawer-gesture';
import {
	type BrnDrawerResolvedSnapPoint,
	type BrnDrawerSnapPoint,
	brnDrawerClosestIndex,
} from './brn-drawer-snap-points';

export const BRN_DRAWER_MIN_SWIPE_THRESHOLD = 10;
export const BRN_DRAWER_DEFAULT_SWIPE_THRESHOLD = 40;
export const BRN_DRAWER_FAST_SWIPE_VELOCITY = 0.5;
export const BRN_DRAWER_SNAP_VELOCITY_THRESHOLD = 0.5;
export const BRN_DRAWER_SNAP_VELOCITY_MULTIPLIER = 300;
export const BRN_DRAWER_MAX_SNAP_VELOCITY = 4;
export const BRN_DRAWER_MIN_RELEASE_VELOCITY = 0.2;
export const BRN_DRAWER_MAX_RELEASE_VELOCITY = 4;
export const BRN_DRAWER_MIN_RELEASE_DURATION = 80;
export const BRN_DRAWER_MAX_RELEASE_DURATION = 360;
export const BRN_DRAWER_MIN_RELEASE_SCALAR = 0.1;
export const BRN_DRAWER_MAX_RELEASE_SCALAR = 1;

export interface BrnDrawerReleaseInput {
	readonly swipeDirection: BrnActivationDirection;
	readonly attributed: boolean;
	readonly reversed: boolean;
	readonly motion: BrnDrawerReleaseMotion;
	readonly size: BrnPx;
	readonly snapPoints: readonly BrnDrawerResolvedSnapPoint[] | null;
	readonly active: BrnDrawerResolvedSnapPoint | null;
	readonly sequential: boolean;
}

export type BrnDrawerRelease =
	| { readonly kind: 'restore' }
	| { readonly kind: 'settle'; readonly snapPoint: BrnDrawerSnapPoint }
	| { readonly kind: 'dismiss'; readonly scalar: number | null; readonly snapPoint: 'kept' | 'cleared' };

const RESTORE: BrnDrawerRelease = { kind: 'restore' };

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

function along(input: BrnDrawerReleaseInput, vector: { readonly x: number; readonly y: number }): number {
	return brnDrawerDisplacement(input.swipeDirection, vector.x, vector.y);
}

export function brnDrawerReleaseScalar(input: BrnDrawerReleaseInput): number | null {
	if (input.size <= 0) {
		return null;
	}
	const base = input.snapPoints === null ? 0 : (input.active?.offset ?? 0);
	const remaining = Math.max(0, input.size - (base + along(input, input.motion.delta)));
	if (remaining <= 0) {
		return null;
	}
	const release = along(input, input.motion.releaseVelocity);
	const velocity = Math.abs(release) > 0 ? release : along(input, input.motion.velocity);
	if (velocity <= BRN_DRAWER_MIN_RELEASE_VELOCITY) {
		return null;
	}
	const clamped = clamp(velocity, BRN_DRAWER_MIN_RELEASE_VELOCITY, BRN_DRAWER_MAX_RELEASE_VELOCITY);
	const duration = clamp(remaining / clamped, BRN_DRAWER_MIN_RELEASE_DURATION, BRN_DRAWER_MAX_RELEASE_DURATION);
	const normalized =
		(duration - BRN_DRAWER_MIN_RELEASE_DURATION) / (BRN_DRAWER_MAX_RELEASE_DURATION - BRN_DRAWER_MIN_RELEASE_DURATION);
	return BRN_DRAWER_MIN_RELEASE_SCALAR + normalized * (BRN_DRAWER_MAX_RELEASE_SCALAR - BRN_DRAWER_MIN_RELEASE_SCALAR);
}

export function brnDrawerSwipeThreshold(size: BrnPx): number {
	return Math.max(size * 0.5, BRN_DRAWER_MIN_SWIPE_THRESHOLD);
}

function dismiss(input: BrnDrawerReleaseInput): BrnDrawerRelease {
	return {
		kind: 'dismiss',
		scalar: brnDrawerReleaseScalar(input),
		snapPoint: input.snapPoints === null ? 'kept' : 'cleared',
	};
}

function releaseWithoutSnapPoints(input: BrnDrawerReleaseInput): BrnDrawerRelease {
	const delta = along(input, input.motion.delta);
	if (!input.attributed) {
		return releaseByThreshold(input);
	}
	if (delta <= 0) {
		return RESTORE;
	}
	if (along(input, input.motion.velocity) >= BRN_DRAWER_FAST_SWIPE_VELOCITY) {
		return dismiss(input);
	}
	return delta > brnDrawerSwipeThreshold(input.size) ? dismiss(input) : RESTORE;
}

const DISMISS_BY_TRAVEL: BrnDrawerRelease = { kind: 'dismiss', scalar: null, snapPoint: 'kept' };

function releaseByThreshold(input: BrnDrawerReleaseInput): BrnDrawerRelease {
	const past = along(input, input.motion.delta) > brnDrawerSwipeThreshold(input.size);
	return past && !input.reversed ? DISMISS_BY_TRAVEL : RESTORE;
}

function releaseBothWays(input: BrnDrawerReleaseInput): BrnDrawerRelease {
	const threshold = input.attributed ? brnDrawerSwipeThreshold(input.size) : BRN_DRAWER_DEFAULT_SWIPE_THRESHOLD;
	return Math.abs(along(input, input.motion.delta)) > threshold ? DISMISS_BY_TRAVEL : RESTORE;
}

function snapVelocity(input: BrnDrawerReleaseInput, dragDelta: number): number {
	const release = along(input, input.motion.releaseVelocity);
	const dragDirection = Math.sign(dragDelta);
	const reversed =
		dragDirection !== 0 &&
		Math.abs(dragDelta) >= BRN_DRAWER_MIN_SWIPE_THRESHOLD &&
		Math.sign(release) !== 0 &&
		Math.sign(release) !== dragDirection;
	return reversed ? along(input, input.motion.velocity) : release;
}

function closeOrSettle(input: BrnDrawerReleaseInput, fallback: BrnDrawerResolvedSnapPoint): BrnDrawerRelease {
	return input.attributed ? dismiss(input) : { kind: 'settle', snapPoint: fallback.value };
}

function nearer(input: BrnDrawerReleaseInput, target: number, point: BrnDrawerResolvedSnapPoint): BrnDrawerRelease {
	return Math.abs(target - input.size) < Math.abs(target - point.offset)
		? closeOrSettle(input, point)
		: { kind: 'settle', snapPoint: point.value };
}

function releaseSequential(
	input: BrnDrawerReleaseInput,
	points: readonly BrnDrawerResolvedSnapPoint[],
	dragDelta: number,
	velocity: number,
	target: number,
): BrnDrawerRelease {
	const ordered = [...points].sort((first, second) => first.offset - second.offset);
	const offsets = ordered.map((point) => point.offset);
	const current = brnDrawerClosestIndex(offsets, input.active?.offset ?? 0);
	const targetPoint = ordered[brnDrawerClosestIndex(offsets, target)];
	if (targetPoint === undefined) {
		return RESTORE;
	}
	const dragDirection = Math.sign(dragDelta);
	const advances =
		dragDirection !== 0 &&
		Math.sign(velocity) === dragDirection &&
		Math.abs(velocity) >= BRN_DRAWER_SNAP_VELOCITY_THRESHOLD;
	if (!advances) {
		return nearer(input, target, targetPoint);
	}
	const adjacentIndex = clamp(current + dragDirection, 0, ordered.length - 1);
	if (adjacentIndex === current) {
		return dragDirection > 0 ? closeOrSettle(input, targetPoint) : nearer(input, target, targetPoint);
	}
	const adjacent = ordered[adjacentIndex];
	if (adjacent === undefined) {
		return nearer(input, target, targetPoint);
	}
	const forced = dragDirection > 0 ? target < adjacent.offset : target > adjacent.offset;
	return forced ? nearer(input, adjacent.offset, adjacent) : nearer(input, target, targetPoint);
}

function releaseWithSnapPoints(
	input: BrnDrawerReleaseInput,
	points: readonly BrnDrawerResolvedSnapPoint[],
): BrnDrawerRelease {
	const vertical = input.swipeDirection === 'down' || input.swipeDirection === 'up';
	if (!vertical) {
		return releaseByThreshold(input);
	}
	if (input.size <= 0) {
		return RESTORE;
	}
	if (points.length === 0) {
		return releaseBothWays(input);
	}
	const dragDelta = along(input, input.motion.delta);
	const velocity = snapVelocity(input, dragDelta);
	const dragTarget = clamp((input.active?.offset ?? 0) + dragDelta, 0, input.size);
	const velocityOffset =
		Math.abs(velocity) >= BRN_DRAWER_SNAP_VELOCITY_THRESHOLD
			? clamp(velocity, -BRN_DRAWER_MAX_SNAP_VELOCITY, BRN_DRAWER_MAX_SNAP_VELOCITY) *
				BRN_DRAWER_SNAP_VELOCITY_MULTIPLIER
			: 0;
	if (input.sequential) {
		return releaseSequential(input, points, dragDelta, velocity, dragTarget);
	}
	const target = clamp(dragTarget + velocityOffset, 0, input.size);
	const closest =
		points[
			brnDrawerClosestIndex(
				points.map((point) => point.offset),
				target,
			)
		];
	if (closest === undefined) {
		return RESTORE;
	}
	if (velocity >= BRN_DRAWER_FAST_SWIPE_VELOCITY && dragDelta > 0) {
		return closeOrSettle(input, closest);
	}
	return nearer(input, target, closest);
}

export function brnDrawerRelease(input: BrnDrawerReleaseInput): BrnDrawerRelease {
	return input.snapPoints === null ? releaseWithoutSnapPoints(input) : releaseWithSnapPoints(input, input.snapPoints);
}
