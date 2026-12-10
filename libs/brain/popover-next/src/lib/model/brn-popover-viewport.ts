import type { BrnActivationDirection, BrnPx, BrnTimeOutcomes, BrnTransitionPhase } from '@spartan-ng/brain/core';
import type { BrnTriggerId } from './brn-popover-model';

export interface BrnPopoverViewportPoint {
	readonly x: BrnPx;
	readonly y: BrnPx;
}

export type BrnPopoverViewportDirection =
	`${Extract<BrnActivationDirection, 'left' | 'right'> | ''} ${Extract<BrnActivationDirection, 'up' | 'down'> | ''}`;

export type BrnPopoverViewportActivation =
	{ readonly kind: 'none' } | { readonly kind: 'activated'; readonly direction: BrnPopoverViewportDirection };

export interface BrnPopoverViewportPrevious<Snapshot> {
	readonly snapshot: Snapshot;
	readonly width: BrnPx;
	readonly height: BrnPx;
}

export type BrnPopoverViewportMorph<Snapshot> =
	| { readonly kind: 'still' }
	| {
			readonly kind: 'morphing';
			readonly run: number;
			readonly previous: BrnPopoverViewportPrevious<Snapshot>;
			readonly phase: BrnTransitionPhase;
	  };

export type BrnPopoverViewportPayloadWait =
	{ readonly kind: 'settled' } | { readonly kind: 'pending'; readonly stale: unknown };

export type BrnPopoverViewportShown<Snapshot> =
	| { readonly kind: 'never' }
	| {
			readonly kind: 'hidden';
			readonly trigger: BrnTriggerId;
			readonly payload: BrnPopoverViewportPayloadWait;
			readonly morph: BrnPopoverViewportMorph<Snapshot>;
	  }
	| {
			readonly kind: 'showing';
			readonly trigger: BrnTriggerId;
			readonly payload: BrnPopoverViewportPayloadWait;
			readonly morph: BrnPopoverViewportMorph<Snapshot>;
	  };

export type BrnPopoverViewportSeen<Snapshot> = Exclude<BrnPopoverViewportShown<Snapshot>, { readonly kind: 'never' }>;

export interface BrnPopoverViewportState<Snapshot> {
	readonly shown: BrnPopoverViewportShown<Snapshot>;
	readonly contentKey: number;
	readonly runs: number;
	readonly activation: BrnPopoverViewportActivation;
}

export interface BrnPopoverViewportContext {
	readonly activationTolerance: BrnPx;
}

export type BrnPopoverViewportPoints =
	| { readonly kind: 'unmeasured' }
	| { readonly kind: 'measured'; readonly from: BrnPopoverViewportPoint; readonly to: BrnPopoverViewportPoint };

export type BrnPopoverViewportCaptured<Snapshot> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'taken';
			readonly previous: BrnPopoverViewportPrevious<Snapshot>;
			readonly points: BrnPopoverViewportPoints;
	  };

export type BrnPopoverViewportPreviousPayload =
	{ readonly kind: 'unknown' } | { readonly kind: 'known'; readonly payload: unknown };

export type BrnPopoverViewportEvent<Snapshot> =
	| {
			readonly type: 'trigger-shown';
			readonly trigger: BrnTriggerId;
			readonly payload: unknown;
			readonly previousPayload: BrnPopoverViewportPreviousPayload;
			readonly captured: BrnPopoverViewportCaptured<Snapshot>;
	  }
	| { readonly type: 'trigger-renamed'; readonly from: BrnTriggerId; readonly to: BrnTriggerId }
	| { readonly type: 'owner-lost' }
	| { readonly type: 'popup-closing' }
	| { readonly type: 'popup-closed' }
	| { readonly type: 'payload-changed'; readonly trigger: BrnTriggerId; readonly payload: unknown }
	| { readonly type: 'frame-painted'; readonly run: number }
	| { readonly type: 'animations-finished'; readonly run: number }
	| { readonly type: 'animations-interrupted'; readonly run: number };

export type BrnPopoverViewportCommand =
	{ readonly type: 'await-frame'; readonly run: number } | { readonly type: 'await-animations'; readonly run: number };

export type BrnPopoverViewportWaitOutcome = BrnTimeOutcomes['after-animations'];

export function brnPopoverViewportFrameEnded<Snapshot>(
	run: number,
	outcome: BrnTimeOutcomes['after-frame'],
): BrnPopoverViewportEvent<Snapshot> {
	switch (outcome) {
		case 'completed':
		case 'refused': {
			return { type: 'frame-painted', run };
		}
	}
}

export function brnPopoverViewportWaitEnded<Snapshot>(
	run: number,
	outcome: BrnPopoverViewportWaitOutcome,
): BrnPopoverViewportEvent<Snapshot> {
	switch (outcome) {
		case 'completed': {
			return { type: 'animations-finished', run };
		}
		case 'interrupted': {
			return { type: 'animations-interrupted', run };
		}
	}
}

export interface BrnPopoverViewportStep<Snapshot> {
	readonly state: BrnPopoverViewportState<Snapshot>;
	readonly commands: readonly BrnPopoverViewportCommand[];
}

export function initialBrnPopoverViewportState<Snapshot>(): BrnPopoverViewportState<Snapshot> {
	return {
		shown: { kind: 'never' },
		contentKey: 0,
		runs: 0,
		activation: { kind: 'none' },
	};
}

export function brnPopoverViewportMorph<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
): BrnPopoverViewportMorph<Snapshot> {
	switch (state.shown.kind) {
		case 'never': {
			return { kind: 'still' };
		}
		case 'hidden':
		case 'showing': {
			return state.shown.morph;
		}
	}
}

function towards<Positive extends string, Negative extends string>(
	value: number,
	tolerance: BrnPx,
	positive: Positive,
	negative: Negative,
): Positive | Negative | '' {
	if (value > tolerance) return positive;
	if (value < -tolerance) return negative;
	return '';
}

export function brnPopoverViewportActivationDirection(
	from: BrnPopoverViewportPoint,
	to: BrnPopoverViewportPoint,
	tolerance: BrnPx,
): BrnPopoverViewportDirection {
	return `${towards(to.x - from.x, tolerance, 'right', 'left')} ${towards(to.y - from.y, tolerance, 'down', 'up')}`;
}

export function brnPopoverViewportActivation<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	points: BrnPopoverViewportPoints,
	context: BrnPopoverViewportContext,
): BrnPopoverViewportActivation {
	switch (points.kind) {
		case 'unmeasured': {
			return state.activation;
		}
		case 'measured': {
			return {
				kind: 'activated',
				direction: brnPopoverViewportActivationDirection(points.from, points.to, context.activationTolerance),
			};
		}
	}
}

export function brnPopoverViewportPayloadAfterSwitch(
	payload: unknown,
	previous: BrnPopoverViewportPreviousPayload,
): BrnPopoverViewportPayloadWait {
	switch (previous.kind) {
		case 'unknown': {
			return { kind: 'settled' };
		}
		case 'known': {
			return payload === previous.payload ? { kind: 'pending', stale: payload } : { kind: 'settled' };
		}
	}
}

export function brnPopoverViewportPayloadOnReturn(
	wait: BrnPopoverViewportPayloadWait,
	payload: unknown,
): BrnPopoverViewportPayloadWait {
	switch (wait.kind) {
		case 'settled': {
			return wait;
		}
		case 'pending': {
			return payload === wait.stale ? wait : { kind: 'settled' };
		}
	}
}
