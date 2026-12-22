import type { BrnMs, BrnPointerType } from '@spartan-ng/brain/core/pure';
import type { BrnDrawerPoint } from './brn-drawer-gesture';
import type {
	BrnDrawerPointerSample,
	BrnDrawerSwipeBaseline,
	BrnDrawerSwipeDirection,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';

export type BrnDrawerTouchScroll = 'no-scroller' | 'scroller-in-control' | 'scroller-yielded';

type BrnDrawerTouchStartScroll = Exclude<BrnDrawerTouchScroll, 'scroller-yielded'>;

export type BrnDrawerTouchClaim = 'drawer-pressed' | 'drawer-not-pressed';

export type BrnDrawerTouchState =
	| { readonly kind: 'idle' }
	| { readonly kind: 'after-pen-press' }
	| { readonly kind: 'outside-popup'; readonly source: BrnDrawerSwipeSource }
	| {
			readonly kind: 'pending-slop';
			readonly source: BrnDrawerSwipeSource;
			readonly origin: BrnDrawerPoint;
			readonly last: BrnDrawerPoint;
			readonly scroll: BrnDrawerTouchStartScroll;
	  }
	| {
			readonly kind: 'on-drawer-axis';
			readonly source: BrnDrawerSwipeSource;
			readonly origin: BrnDrawerPoint;
			readonly last: BrnDrawerPoint;
			readonly scroll: BrnDrawerTouchScroll;
			readonly claim: BrnDrawerTouchClaim;
	  }
	| { readonly kind: 'yielded-to-scroll'; readonly source: BrnDrawerSwipeSource };

export type BrnDrawerTouchTarget =
	| { readonly kind: 'ignored' }
	| {
			readonly kind: 'tracked';
			readonly pressesPopup: boolean;
			readonly scroller: boolean;
			readonly crossAxisTarget: boolean;
	  };

export type BrnDrawerTouchScroller =
	| { readonly kind: 'none' }
	| { readonly kind: 'not-overflowing' }
	| { readonly kind: 'overflowing'; readonly atSwipeEdge: boolean };

export interface BrnDrawerTouchMove {
	readonly source: BrnDrawerSwipeSource;
	readonly sample: BrnDrawerPointerSample;
	readonly fingers: number;
	readonly pressesPopup: boolean;
	readonly cancelable: boolean;
	readonly selectsText: boolean;
	readonly scroller: BrnDrawerTouchScroller;
}

export type BrnDrawerTouchEvent =
	| {
			readonly type: 'touch-started';
			readonly source: BrnDrawerSwipeSource;
			readonly sample: BrnDrawerPointerSample;
			readonly target: BrnDrawerTouchTarget;
	  }
	| ({ readonly type: 'touch-moved' } & BrnDrawerTouchMove)
	| { readonly type: 'touch-ended'; readonly source: BrnDrawerSwipeSource; readonly time: BrnMs }
	| { readonly type: 'touch-cancelled'; readonly source: BrnDrawerSwipeSource; readonly time: BrnMs }
	| { readonly type: 'pointer-pressed'; readonly pointerType: BrnPointerType }
	| { readonly type: 'pointer-ended' };

export type BrnDrawerTouchOutsideEvent = never;

interface BrnDrawerTouchSwipeSample {
	readonly source: BrnDrawerSwipeSource;
	readonly pointer: BrnDrawerPointerSample;
}

export type BrnDrawerTouchReleaseCause = 'tracked-touch-ended' | 'other-touch-ended' | 'touch-cancelled';

export type BrnDrawerTouchCommand =
	| ({ readonly type: 'press-swipe'; readonly baseline: BrnDrawerSwipeBaseline } & BrnDrawerTouchSwipeSample)
	| ({ readonly type: 'drive-swipe' } & BrnDrawerTouchSwipeSample)
	| {
			readonly type: 'release-swipe';
			readonly cause: BrnDrawerTouchReleaseCause;
			readonly source: BrnDrawerSwipeSource;
			readonly time: BrnMs;
	  }
	| { readonly type: 'cancel-swipe'; readonly source: BrnDrawerSwipeSource };

export type BrnDrawerTouchResult =
	| { readonly kind: 'none' }
	| { readonly kind: 'leave' }
	| { readonly kind: 'block'; readonly prevent: boolean }
	| { readonly kind: 'drive'; readonly prevent: boolean };

export interface BrnDrawerTouchContext {
	readonly swipeDirection: BrnDrawerSwipeDirection;
	readonly swipeEnabled: boolean;
}

export interface BrnDrawerTouchStep {
	readonly state: BrnDrawerTouchState;
	readonly commands: readonly BrnDrawerTouchCommand[];
	readonly result: BrnDrawerTouchResult;
}
