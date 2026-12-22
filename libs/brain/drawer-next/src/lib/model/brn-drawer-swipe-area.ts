import type { BrnMs, BrnPressInput, BrnPx, BrnPxPoint } from '@spartan-ng/brain/core/pure';
import type { BrnPopoverSwipeGuardSource, BrnTriggerId } from '@spartan-ng/brain/popover-next';
import type { BrnDrawerTrack } from './brn-drawer-gesture';
import type { BrnDrawerPointerSample, BrnDrawerSwipeDirection, BrnDrawerSwipeSource } from './brn-drawer-model';
import type {
	BrnDrawerSwipeAreaClosedOffset,
	BrnDrawerSwipeAreaTransformReading,
} from './brn-drawer-swipe-area-geometry';
import { brnDrawerSwipeAreaPressed } from './brn-drawer-swipe-area-presses';
import type {
	BrnDrawerSwipeAreaScrollEdgeReading,
	BrnDrawerSwipeAreaScrollerReading,
} from './brn-drawer-swipe-area-scroll';
import {
	brnDrawerSwipeAreaDisabled,
	brnDrawerSwipeAreaEnded,
	brnDrawerSwipeAreaInterrupted,
	brnDrawerSwipeAreaMoved,
	brnDrawerSwipeAreaMovedUnpressed,
	brnDrawerSwipeAreaMovedWithTwoFingers,
	brnDrawerSwipeAreaOpened,
	brnDrawerSwipeAreaPopupMounted,
} from './brn-drawer-swipe-area-steps';

export type BrnDrawerSwipeAreaPhase = 'unlocked' | 'open-axis' | 'opened';

export type BrnDrawerSwipeAreaKey = BrnPopoverSwipeGuardSource;

export type BrnDrawerSwipeAreaControlReading =
	{ readonly kind: 'not-observed' } | { readonly kind: 'observed'; readonly over: boolean };

export interface BrnDrawerSwipeAreaTouch {
	readonly area: BrnDrawerSwipeAreaKey;
	readonly source: BrnDrawerSwipeSource;
}

export interface BrnDrawerSwipeAreaPress extends BrnDrawerSwipeAreaTouch {
	readonly trigger: BrnTriggerId;
	readonly input: BrnPressInput;
	readonly direction: BrnDrawerSwipeDirection;
	readonly origin: BrnPxPoint;
	readonly startTime: BrnMs;
	readonly offset: BrnPxPoint;
}

export type BrnDrawerSwipeAreaShown =
	{ readonly kind: 'none' } | { readonly kind: 'kept'; readonly offset: BrnPxPoint };

export interface BrnDrawerSwipeAreaDrag {
	readonly track: BrnDrawerTrack;
	readonly phase: BrnDrawerSwipeAreaPhase;
	readonly shown: BrnDrawerSwipeAreaShown;
	readonly closed: BrnDrawerSwipeAreaClosedOffset;
}

export type BrnDrawerSwipeAreaState =
	| { readonly kind: 'idle' }
	| ({ readonly kind: 'awaiting-axis'; readonly overScroller: boolean } & BrnDrawerSwipeAreaPress)
	| ({ readonly kind: 'awaiting-scroll-edge' } & BrnDrawerSwipeAreaPress)
	| ({ readonly kind: 'awaiting-clear-point' } & BrnDrawerSwipeAreaPress)
	| ({ readonly kind: 'left-to-browser' } & BrnDrawerSwipeAreaTouch)
	| ({ readonly kind: 'swiping' } & BrnDrawerSwipeAreaPress & BrnDrawerSwipeAreaDrag);

export type BrnDrawerSwipeAreaEvent =
	| {
			readonly type: 'area-pressed';
			readonly area: BrnDrawerSwipeAreaKey;
			readonly trigger: BrnTriggerId;
			readonly source: BrnDrawerSwipeSource;
			readonly input: BrnPressInput;
			readonly direction: BrnDrawerSwipeDirection;
			readonly pointer: BrnDrawerPointerSample;
			readonly overControl: boolean;
			readonly scroller: BrnDrawerSwipeAreaScrollerReading;
	  }
	| {
			readonly type: 'area-moved';
			readonly area: BrnDrawerSwipeAreaKey;
			readonly source: BrnDrawerSwipeSource;
			readonly pointer: BrnDrawerPointerSample;
			readonly control: BrnDrawerSwipeAreaControlReading;
			readonly defaultPrevented: boolean;
			readonly scrollEdge: BrnDrawerSwipeAreaScrollEdgeReading;
	  }
	| {
			readonly type: 'area-moved-with-two-fingers';
			readonly area: BrnDrawerSwipeAreaKey;
			readonly source: BrnDrawerSwipeSource;
			readonly pointer: BrnDrawerPointerSample;
	  }
	| ({ readonly type: 'area-released'; readonly time: BrnMs } & BrnDrawerSwipeAreaTouch)
	| {
			readonly type: 'area-moved-unpressed';
			readonly area: BrnDrawerSwipeAreaKey;
			readonly source: BrnDrawerSwipeSource;
			readonly pointer: BrnDrawerPointerSample;
	  }
	| ({ readonly type: 'area-moved-other-button' } & BrnDrawerSwipeAreaTouch)
	| ({ readonly type: 'area-cancelled'; readonly time: BrnMs } & BrnDrawerSwipeAreaTouch)
	| { readonly type: 'area-disabled'; readonly area: BrnDrawerSwipeAreaKey }
	| { readonly type: 'drawer-opened' }
	| { readonly type: 'area-popup-mounted'; readonly popupTransform: BrnDrawerSwipeAreaTransformReading };

export type BrnDrawerSwipeAreaOutsideEvent = never;

export interface BrnDrawerSwipeAreaContext {
	readonly open: boolean;
	readonly popupWidth: BrnPx;
	readonly popupHeight: BrnPx;
}

export type BrnDrawerSwipeAreaCommand =
	| { readonly type: 'guard-swipe-started'; readonly area: BrnDrawerSwipeAreaKey }
	| { readonly type: 'guard-swipe-finished'; readonly area: BrnDrawerSwipeAreaKey }
	| { readonly type: 'capture-pointer'; readonly trigger: BrnTriggerId; readonly pointerId: number }
	| { readonly type: 'release-pointer'; readonly trigger: BrnTriggerId; readonly pointerId: number }
	| { readonly type: 'open-drawer'; readonly trigger: BrnTriggerId; readonly input: BrnPressInput }
	| { readonly type: 'close-drawer' };

export interface BrnDrawerSwipeAreaStep {
	readonly state: BrnDrawerSwipeAreaState;
	readonly commands: readonly BrnDrawerSwipeAreaCommand[];
}

export { BRN_DRAWER_SWIPE_OPEN_START, BRN_DRAWER_SWIPE_OPEN_VELOCITY } from './brn-drawer-swipe-area-steps';

const IDLE: BrnDrawerSwipeAreaState = { kind: 'idle' };

export function brnInitialDrawerSwipeArea(): BrnDrawerSwipeAreaState {
	return IDLE;
}

export type BrnDrawerSwipeAreaHeld = Exclude<BrnDrawerSwipeAreaState, { readonly kind: 'idle' }>;

function whileHeld(
	state: BrnDrawerSwipeAreaHeld,
	event: BrnDrawerSwipeAreaEvent,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	switch (event.type) {
		case 'area-pressed': {
			return brnDrawerSwipeAreaPressed(state, event);
		}
		case 'area-moved': {
			return brnDrawerSwipeAreaMoved(state, event, context);
		}
		case 'area-released':
		case 'area-cancelled': {
			return brnDrawerSwipeAreaEnded(state, event, context);
		}
		case 'area-moved-unpressed': {
			return brnDrawerSwipeAreaMovedUnpressed(state, event, context);
		}
		case 'area-moved-other-button': {
			return brnDrawerSwipeAreaInterrupted(state, event);
		}
		case 'area-moved-with-two-fingers': {
			return brnDrawerSwipeAreaMovedWithTwoFingers(state, event);
		}
		case 'drawer-opened': {
			return brnDrawerSwipeAreaOpened(state);
		}
		case 'area-disabled': {
			return brnDrawerSwipeAreaDisabled(state);
		}
		case 'area-popup-mounted': {
			return { state: brnDrawerSwipeAreaPopupMounted(state, event.popupTransform, context), commands: [] };
		}
	}
}

function whileIdle(event: BrnDrawerSwipeAreaEvent, context: BrnDrawerSwipeAreaContext): BrnDrawerSwipeAreaStep {
	switch (event.type) {
		case 'area-pressed': {
			return context.open ? { state: IDLE, commands: [] } : brnDrawerSwipeAreaPressed(IDLE, event);
		}
		case 'area-moved':
		case 'area-moved-with-two-fingers':
		case 'drawer-opened':
		case 'area-released':
		case 'area-moved-unpressed':
		case 'area-cancelled':
		case 'area-moved-other-button':
		case 'area-disabled':
		case 'area-popup-mounted': {
			return { state: IDLE, commands: [] };
		}
	}
}

export function nextBrnDrawerSwipeArea(
	state: BrnDrawerSwipeAreaState,
	event: BrnDrawerSwipeAreaEvent,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	switch (state.kind) {
		case 'idle': {
			return whileIdle(event, context);
		}
		case 'awaiting-axis':
		case 'awaiting-scroll-edge':
		case 'awaiting-clear-point':
		case 'left-to-browser':
		case 'swiping': {
			return whileHeld(state, event, context);
		}
	}
}
