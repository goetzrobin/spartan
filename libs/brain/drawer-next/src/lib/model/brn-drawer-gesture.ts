import { type BrnActivationDirection, type BrnMs, type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';

export interface BrnDrawerPoint {
	readonly x: BrnPx;
	readonly y: BrnPx;
}

export interface BrnDrawerVelocity {
	readonly x: number;
	readonly y: number;
}

export interface BrnDrawerSample {
	readonly offset: BrnDrawerPoint;
	readonly time: BrnMs;
}

export type BrnDrawerTrackKind = 'moving' | 'stationary';

export interface BrnDrawerTrack {
	readonly kind: BrnDrawerTrackKind;
	readonly last: BrnDrawerSample;
	readonly velocity: BrnDrawerVelocity;
}

export interface BrnDrawerReleaseMotion {
	readonly delta: BrnDrawerVelocity;
	readonly velocity: BrnDrawerVelocity;
	readonly releaseVelocity: BrnDrawerVelocity;
}

export type BrnDrawerAttribution = 'unattributed' | 'drawer-axis' | 'cross-axis';

export const BRN_DRAWER_AXIS_LOCK_SLOP = 6;
export const BRN_DRAWER_AXIS_LOCK_BIAS = 2;
export const BRN_DRAWER_MIN_VELOCITY_DURATION = 50;
export const BRN_DRAWER_MIN_RELEASE_VELOCITY_DURATION = 4;
export const BRN_DRAWER_MAX_RELEASE_VELOCITY_AGE = 80;
export const BRN_DRAWER_MIN_VELOCITY_SAMPLE_DISTANCE = 1;

export const BRN_DRAWER_NO_OFFSET: BrnDrawerPoint = { x: brnPx(0), y: brnPx(0) };

const STILL: BrnDrawerVelocity = { x: 0, y: 0 };

export function brnDrawerDisplacement(direction: BrnActivationDirection, x: number, y: number): number {
	switch (direction) {
		case 'down': {
			return y;
		}
		case 'up': {
			return -y;
		}
		case 'right': {
			return x;
		}
		case 'left': {
			return -x;
		}
	}
}

export function brnDrawerCrossDisplacement(direction: BrnActivationDirection, x: number, y: number): number {
	switch (direction) {
		case 'down':
		case 'up': {
			return x;
		}
		case 'left':
		case 'right': {
			return y;
		}
	}
}

export function brnDrawerAttribute(direction: BrnActivationDirection, x: number, y: number): BrnDrawerAttribution {
	const along = Math.abs(brnDrawerDisplacement(direction, x, y));
	const cross = Math.abs(brnDrawerCrossDisplacement(direction, x, y));
	if (cross >= BRN_DRAWER_AXIS_LOCK_SLOP && cross > along + BRN_DRAWER_AXIS_LOCK_BIAS) {
		return 'cross-axis';
	}
	return along >= BRN_DRAWER_AXIS_LOCK_SLOP ? 'drawer-axis' : 'unattributed';
}

export function brnDrawerDragToward(
	direction: BrnActivationDirection,
	snaps: boolean,
	offset: BrnDrawerPoint,
): BrnActivationDirection | null {
	const horizontal = Math.abs(offset.x) >= Math.abs(offset.y);
	const sideways = offset.x > 0 ? 'right' : 'left';
	const upright = offset.y > 0 ? 'down' : 'up';
	const along = horizontal ? sideways : upright;
	const bothWays = snaps && !horizontal && (direction === 'down' || direction === 'up');
	return bothWays || along === direction ? along : null;
}

export function brnDrawerDragOffset(
	direction: BrnActivationDirection,
	snaps: boolean,
	offset: BrnDrawerPoint,
): BrnDrawerPoint {
	const damped = (delta: BrnPx, allowed: boolean): BrnPx =>
		allowed ? delta : brnPx(Math.sign(delta) * Math.sqrt(Math.abs(delta)));
	switch (direction) {
		case 'down': {
			return { x: brnPx(0), y: damped(offset.y, snaps || offset.y > 0) };
		}
		case 'up': {
			return { x: brnPx(0), y: damped(offset.y, snaps || offset.y < 0) };
		}
		case 'right': {
			return { x: damped(offset.x, offset.x > 0), y: brnPx(0) };
		}
		case 'left': {
			return { x: damped(offset.x, offset.x < 0), y: brnPx(0) };
		}
	}
}

function trackKind(from: BrnDrawerPoint, to: BrnDrawerPoint): BrnDrawerTrackKind {
	return Math.abs(to.x - from.x) < BRN_DRAWER_MIN_VELOCITY_SAMPLE_DISTANCE &&
		Math.abs(to.y - from.y) < BRN_DRAWER_MIN_VELOCITY_SAMPLE_DISTANCE
		? 'stationary'
		: 'moving';
}

export function brnDrawerStartTrack(sample: BrnDrawerSample): BrnDrawerTrack {
	return { kind: 'moving', last: sample, velocity: STILL };
}

export function brnDrawerRecordSample(track: BrnDrawerTrack, sample: BrnDrawerSample): BrnDrawerTrack {
	if (sample.time <= track.last.time) {
		return { ...track, last: sample };
	}
	const kind = trackKind(track.last.offset, sample.offset);
	if (kind === 'stationary' && track.kind === 'moving') {
		return { ...track, kind };
	}
	const duration = Math.max(sample.time - track.last.time, BRN_DRAWER_MIN_RELEASE_VELOCITY_DURATION);
	return {
		kind,
		last: sample,
		velocity: {
			x: (sample.offset.x - track.last.offset.x) / duration,
			y: (sample.offset.y - track.last.offset.y) / duration,
		},
	};
}

function releaseVelocity(track: BrnDrawerTrack, end: BrnDrawerSample): BrnDrawerVelocity {
	if (end.time < track.last.time) {
		return track.velocity;
	}
	const age = end.time - track.last.time;
	if (age > BRN_DRAWER_MAX_RELEASE_VELOCITY_AGE) {
		return STILL;
	}
	const duration = Math.max(age, BRN_DRAWER_MIN_RELEASE_VELOCITY_DURATION);
	const dx = end.offset.x - track.last.offset.x;
	const dy = end.offset.y - track.last.offset.y;
	return {
		x: Math.abs(dx) >= BRN_DRAWER_MIN_VELOCITY_SAMPLE_DISTANCE ? dx / duration : track.velocity.x,
		y: Math.abs(dy) >= BRN_DRAWER_MIN_VELOCITY_SAMPLE_DISTANCE ? dy / duration : track.velocity.y,
	};
}

export function brnDrawerReleaseMotion(
	startTime: BrnMs,
	track: BrnDrawerTrack,
	end: BrnDrawerSample,
): BrnDrawerReleaseMotion {
	const duration = end.time > startTime ? end.time - startTime : 0;
	const velocityDuration = duration > 0 ? Math.max(duration, BRN_DRAWER_MIN_VELOCITY_DURATION) : 0;
	return {
		delta: { x: end.offset.x, y: end.offset.y },
		velocity: velocityDuration > 0 ? { x: end.offset.x / velocityDuration, y: end.offset.y / velocityDuration } : STILL,
		releaseVelocity: releaseVelocity(track, end),
	};
}
