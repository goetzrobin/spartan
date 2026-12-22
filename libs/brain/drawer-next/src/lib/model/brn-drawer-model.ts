import type { BrnTimeOutcomes } from '@spartan-ng/brain/core';
import { type BrnActivationDirection, type BrnMs, type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import type { BrnDrawerPoint, BrnDrawerTrack } from './brn-drawer-gesture';
import type { BrnDrawerReversal, BrnDrawerTurn } from './brn-drawer-reversal';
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

export type BrnDrawerHeightMode =
	{ readonly kind: 'measured' } | { readonly kind: 'pin-pending' } | { readonly kind: 'pinned' };

export type BrnDrawerPopupPresence = 'mounted' | 'unmounted';

export interface BrnDrawerShared {
	readonly popup: BrnDrawerPopupPresence;
	readonly layout: BrnDrawerLayout;
	readonly height: BrnDrawerHeightMode;
	readonly snap: BrnDrawerSnapSelection;
}

export type BrnDrawerSwipeBaseline = 'first-move' | 'press';

export type BrnDrawerParentReport = 'quiet' | 'reported';

export interface BrnDrawerPress {
	readonly source: BrnDrawerSwipeSource;
	readonly origin: BrnDrawerPoint;
	readonly startTime: BrnMs;
	readonly track: BrnDrawerTrack;
	readonly turn: BrnDrawerTurn;
	readonly threshold: BrnPx;
}

export interface BrnDrawerOwnedDrag {
	readonly toward: BrnDrawerSwipeDirection;
	readonly firstTravel: BrnPx;
	readonly reversal: BrnDrawerReversal;
}

export interface BrnDrawerSwipe extends BrnDrawerPress {
	readonly offset: BrnDrawerPoint;
	readonly parentReport: BrnDrawerParentReport;
}

export type BrnDrawerSnapEffect =
	{ readonly kind: 'kept' } | { readonly kind: 'cleared'; readonly restore: BrnDrawerSnapPoint | null };

export interface BrnDrawerDismissal {
	readonly snapEffect: BrnDrawerSnapEffect;
	readonly offset: BrnDrawerPoint;
	readonly scalar: number | null;
}

export interface BrnDrawerDismissed {
	readonly offset: BrnDrawerPoint;
	readonly scalar: number | null;
}

export type BrnDrawerPhase =
	| { readonly kind: 'resting' }
	| ({ readonly kind: 'pressed'; readonly baseline: BrnDrawerSwipeBaseline } & BrnDrawerPress)
	| ({ readonly kind: 'drifting' } & BrnDrawerSwipe)
	| ({ readonly kind: 'swiping' } & BrnDrawerOwnedDrag & BrnDrawerSwipe)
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

export type BrnDrawerSwipeSource =
	{ readonly kind: 'pointer'; readonly pointerId: number } | { readonly kind: 'touch'; readonly touchId: number };

export interface BrnDrawerPointerSample {
	readonly clientX: BrnPx;
	readonly clientY: BrnPx;
	readonly time: BrnMs;
}

export type BrnDrawerChangeReason = BrnPopoverChangeDetails['reason'];

export type BrnDrawerSnapChange =
	| { readonly kind: 'swipe-settled'; readonly value: BrnDrawerSnapPoint }
	| { readonly kind: 'swipe-dismissed'; readonly value: null }
	| { readonly kind: 'swipe-refused'; readonly value: BrnDrawerSnapPoint | null }
	| { readonly kind: 'swipe-closed'; readonly value: BrnDrawerSnapPoint | null }
	| { readonly kind: 'requested'; readonly value: BrnDrawerSnapPoint | null }
	| {
			readonly kind: 'drawer-closed';
			readonly value: BrnDrawerSnapPoint | null;
			readonly reason: BrnDrawerChangeReason;
	  };

export function brnDrawerSnapChangeReason(change: BrnDrawerSnapChange): BrnDrawerChangeReason {
	switch (change.kind) {
		case 'swipe-settled':
		case 'swipe-dismissed':
		case 'swipe-refused':
		case 'swipe-closed': {
			return 'swipe';
		}
		case 'requested': {
			return 'none';
		}
		case 'drawer-closed': {
			return change.reason;
		}
	}
}

export type BrnDrawerSwipeCloseAnswer = 'closing' | 'refused' | 'waiting';

export type BrnDrawerEvent =
	| { readonly type: 'measured'; readonly layout: BrnDrawerLayout }
	| { readonly type: 'popup-unmounted' }
	| { readonly type: 'snap-point-input'; readonly input: BrnDrawerSnapInput }
	| { readonly type: 'snap-points-input' }
	| { readonly type: 'snap-point-requested'; readonly value: BrnDrawerSnapPoint | null }
	| {
			readonly type: 'swipe-pressed';
			readonly baseline: BrnDrawerSwipeBaseline;
			readonly source: BrnDrawerSwipeSource;
			readonly pointer: BrnDrawerPointerSample;
	  }
	| {
			readonly type: 'swipe-moved';
			readonly source: BrnDrawerSwipeSource;
			readonly pointer: BrnDrawerPointerSample;
	  }
	| {
			readonly type: 'swipe-moved-unpressed';
			readonly source: BrnDrawerSwipeSource;
			readonly pointer: BrnDrawerPointerSample;
	  }
	| { readonly type: 'swipe-released'; readonly source: BrnDrawerSwipeSource; readonly time: BrnMs }
	| { readonly type: 'swipe-pointer-cancelled'; readonly source: BrnDrawerSwipeSource; readonly time: BrnMs }
	| { readonly type: 'swipe-cancelled'; readonly source: BrnDrawerSwipeSource }
	| { readonly type: 'swipe-moved-other-button'; readonly source: BrnDrawerSwipeSource }
	| { readonly type: 'swipe-close-answered'; readonly answer: BrnDrawerSwipeCloseAnswer }
	| { readonly type: 'open-input-frame-ended'; readonly outcome: BrnTimeOutcomes['after-frame'] }
	| { readonly type: 'closed'; readonly reason: BrnDrawerChangeReason }
	| { readonly type: 'opened' }
	| { readonly type: 'hidden' }
	| { readonly type: 'nested-drawer-present' }
	| { readonly type: 'nested-drawer-absent' }
	| { readonly type: 'destroyed' };

export type BrnDrawerOutsideEvent = never;

export type BrnDrawerCommand =
	| { readonly type: 'capture-pointer'; readonly pointerId: number }
	| { readonly type: 'release-pointer'; readonly pointerId: number }
	| { readonly type: 'request-swipe-close' }
	| { readonly type: 'wait-open-input-frame' }
	| { readonly type: 'cancel-open-input-frame' }
	| { readonly type: 'listen-touch-moves' }
	| { readonly type: 'unlisten-touch-moves' }
	| { readonly type: 'emit-snap-point-change'; readonly change: BrnDrawerSnapChange };

export interface BrnDrawerStep {
	readonly state: BrnDrawerState;
	readonly commands: readonly BrnDrawerCommand[];
}

export const BRN_DRAWER_UNMEASURED: BrnDrawerLayout = {
	popupHeight: brnPx(0),
	popupWidth: brnPx(0),
	viewportHeight: brnPx(0),
	rootFontSize: brnPx(16),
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
		popup: 'unmounted',
		layout: BRN_DRAWER_UNMEASURED,
		height: { kind: 'measured' },
		snap:
			input.kind === 'set'
				? { kind: 'controlled', value: input.value }
				: { kind: 'uncontrolled', value: context.defaultSnapPoint },
	};
}
