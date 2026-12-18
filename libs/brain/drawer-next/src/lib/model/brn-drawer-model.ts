import type { BrnActivationDirection, BrnMs, BrnPx } from '@spartan-ng/brain/core';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import type { BrnDrawerPoint, BrnDrawerTrack } from './brn-drawer-gesture';
import { BRN_DRAWER_ZERO, brnDrawerPixels } from './brn-drawer-pixels';
import type { BrnDrawerSnapPoint } from './brn-drawer-snap-points';

export type BrnDrawerSwipeDirection = BrnActivationDirection;

export interface BrnDrawerLayout {
	readonly popupHeight: BrnPx;
	readonly popupWidth: BrnPx;
	readonly viewportHeight: BrnPx;
	readonly rootFontSize: BrnPx;
}

export type BrnDrawerSnapSelection =
	| { readonly kind: 'uncontrolled'; readonly value: BrnDrawerSnapPoint | null }
	| { readonly kind: 'controlled'; readonly value: BrnDrawerSnapPoint | null };

export type BrnDrawerSnapInput =
	{ readonly kind: 'unset' } | { readonly kind: 'set'; readonly value: BrnDrawerSnapPoint | null };

export interface BrnDrawerShared {
	readonly layout: BrnDrawerLayout;
	readonly snap: BrnDrawerSnapSelection;
}

export interface BrnDrawerSwipe {
	readonly pointerId: number;
	readonly origin: BrnDrawerPoint;
	readonly startTime: BrnMs;
	readonly offset: BrnDrawerPoint;
	readonly track: BrnDrawerTrack;
}

export interface BrnDrawerDismissal {
	readonly restore: BrnDrawerSnapPoint | null;
	readonly offset: BrnDrawerPoint;
	readonly scalar: number | null;
}

export interface BrnDrawerDismissed {
	readonly offset: BrnDrawerPoint;
	readonly scalar: number | null;
}

export type BrnDrawerPhase =
	| { readonly kind: 'resting' }
	| ({ readonly kind: 'pressed' } & BrnDrawerSwipe)
	| ({ readonly kind: 'swiping' } & BrnDrawerSwipe)
	| ({ readonly kind: 'dismissing' } & BrnDrawerDismissal)
	| ({ readonly kind: 'awaiting-close' } & BrnDrawerDismissal)
	| ({ readonly kind: 'dismissed' } & BrnDrawerDismissed);

export type BrnDrawerLive = BrnDrawerPhase & BrnDrawerShared;

export type BrnDrawerState = BrnDrawerLive | { readonly kind: 'destroyed' };

export interface BrnDrawerContext {
	readonly swipeDirection: BrnDrawerSwipeDirection;
	readonly snapPoints: readonly BrnDrawerSnapPoint[];
	readonly defaultSnapPoint: BrnDrawerSnapPoint | null;
	readonly snapToSequentialPoints: boolean;
	readonly swipeEnabled: boolean;
}

export interface BrnDrawerPointerSample {
	readonly pointerId: number;
	readonly clientX: BrnPx;
	readonly clientY: BrnPx;
	readonly time: BrnMs;
}

export type BrnDrawerChangeReason = BrnPopoverChangeDetails['reason'];

export type BrnDrawerSwipeCloseAnswer = 'closing' | 'refused' | 'waiting';

export type BrnDrawerEvent =
	| { readonly type: 'measured'; readonly layout: BrnDrawerLayout }
	| { readonly type: 'snap-point-input'; readonly input: BrnDrawerSnapInput }
	| { readonly type: 'snap-points-input' }
	| { readonly type: 'snap-point-requested'; readonly value: BrnDrawerSnapPoint | null }
	| { readonly type: 'swipe-pressed'; readonly pointer: BrnDrawerPointerSample }
	| { readonly type: 'swipe-moved'; readonly pointer: BrnDrawerPointerSample }
	| { readonly type: 'swipe-released'; readonly pointer: BrnDrawerPointerSample }
	| { readonly type: 'swipe-cancelled'; readonly pointerId: number }
	| { readonly type: 'swipe-close-answered'; readonly answer: BrnDrawerSwipeCloseAnswer }
	| { readonly type: 'closed'; readonly reason: BrnDrawerChangeReason }
	| { readonly type: 'opened' }
	| { readonly type: 'hidden' }
	| { readonly type: 'destroyed' };

export type BrnDrawerOutsideEvent = never;

export type BrnDrawerCommand =
	| { readonly type: 'capture-pointer'; readonly pointerId: number }
	| { readonly type: 'release-pointer'; readonly pointerId: number }
	| { readonly type: 'request-swipe-close' }
	| {
			readonly type: 'emit-snap-point-change';
			readonly value: BrnDrawerSnapPoint | null;
			readonly reason: BrnDrawerChangeReason;
	  };

export interface BrnDrawerStep {
	readonly state: BrnDrawerState;
	readonly commands: readonly BrnDrawerCommand[];
}

export const BRN_DRAWER_UNMEASURED: BrnDrawerLayout = {
	popupHeight: BRN_DRAWER_ZERO,
	popupWidth: BRN_DRAWER_ZERO,
	viewportHeight: BRN_DRAWER_ZERO,
	rootFontSize: brnDrawerPixels(16),
};

export function brnDrawerSnapFallback(snap: BrnDrawerSnapSelection, context: BrnDrawerContext): BrnDrawerSnapSelection {
	if (snap.kind === 'controlled' || context.snapPoints.length === 0) {
		return snap;
	}
	const listed = snap.value !== null && context.snapPoints.some((point) => Object.is(point, snap.value));
	return listed ? snap : { kind: 'uncontrolled', value: context.defaultSnapPoint };
}

export function brnInitialDrawerState(input: BrnDrawerSnapInput, context: BrnDrawerContext): BrnDrawerLive {
	return {
		kind: 'resting',
		layout: BRN_DRAWER_UNMEASURED,
		snap:
			input.kind === 'set'
				? { kind: 'controlled', value: input.value }
				: { kind: 'uncontrolled', value: context.defaultSnapPoint },
	};
}
