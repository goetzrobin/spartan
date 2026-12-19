import { type BrnMs, type BrnPressInput, type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';
import type { BrnPopoverSwipeGuardSource, BrnTriggerId } from '@spartan-ng/brain/popover-next';
import {
	type BrnDrawerPoint,
	type BrnDrawerTrack,
	brnDrawerDisplacement,
	brnDrawerRecordSample,
	brnDrawerReleaseMotion,
	brnDrawerStartTrack,
} from './brn-drawer-gesture';
import type { BrnDrawerPointerSample, BrnDrawerSwipeDirection, BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnDrawerSameSource } from './brn-drawer-step-helpers';
import {
	type BrnDrawerSwipeAreaClosedOffset,
	type BrnDrawerSwipeAreaTransformReading,
	brnDrawerSwipeAreaLocked,
	brnDrawerSwipeAreaPopupSize,
	brnDrawerSwipeAreaResolveClosed,
	brnDrawerSwipeOpenThreshold,
} from './brn-drawer-swipe-area-geometry';
import {
	type BrnDrawerSwipeAreaScroll,
	type BrnDrawerSwipeAreaScrollEdgeReading,
	type BrnDrawerSwipeAreaScrollerReading,
	brnDrawerSwipeAreaScrollAfterMove,
	brnDrawerSwipeAreaStartScroll,
} from './brn-drawer-swipe-area-scroll';

export const BRN_DRAWER_SWIPE_OPEN_VELOCITY = 0.1;
export const BRN_DRAWER_SWIPE_OPEN_START = 1;

export type BrnDrawerSwipeAreaAxis = 'unlocked' | 'open-axis' | 'cross-axis';

export type BrnDrawerSwipeAreaKey = BrnPopoverSwipeGuardSource;

export interface BrnDrawerSwipeAreaGesture {
	readonly area: BrnDrawerSwipeAreaKey;
	readonly trigger: BrnTriggerId;
	readonly source: BrnDrawerSwipeSource;
	readonly input: BrnPressInput;
	readonly direction: BrnDrawerSwipeDirection;
	readonly origin: BrnDrawerPoint;
	readonly startTime: BrnMs;
	readonly offset: BrnDrawerPoint;
	readonly track: BrnDrawerTrack;
	readonly axis: BrnDrawerSwipeAreaAxis;
	readonly scroll: BrnDrawerSwipeAreaScroll;
	readonly closed: BrnDrawerSwipeAreaClosedOffset;
	readonly opened: boolean;
}

export type BrnDrawerSwipeAreaState =
	{ readonly kind: 'idle' } | ({ readonly kind: 'swiping' } & BrnDrawerSwipeAreaGesture);

export type BrnDrawerSwipeAreaEvent =
	| {
			readonly type: 'area-pressed';
			readonly area: BrnDrawerSwipeAreaKey;
			readonly trigger: BrnTriggerId;
			readonly source: BrnDrawerSwipeSource;
			readonly input: BrnPressInput;
			readonly direction: BrnDrawerSwipeDirection;
			readonly pointer: BrnDrawerPointerSample;
			readonly scroller: BrnDrawerSwipeAreaScrollerReading;
	  }
	| {
			readonly type: 'area-moved';
			readonly source: BrnDrawerSwipeSource;
			readonly pointer: BrnDrawerPointerSample;
			readonly scrollEdge: BrnDrawerSwipeAreaScrollEdgeReading;
			readonly popupTransform: BrnDrawerSwipeAreaTransformReading;
	  }
	| {
			readonly type: 'area-released';
			readonly source: BrnDrawerSwipeSource;
			readonly pointer: BrnDrawerPointerSample;
	  }
	| {
			readonly type: 'area-moved-unpressed';
			readonly source: BrnDrawerSwipeSource;
			readonly pointer: BrnDrawerPointerSample;
	  }
	| { readonly type: 'area-moved-other-button'; readonly source: BrnDrawerSwipeSource }
	| { readonly type: 'area-cancelled'; readonly source: BrnDrawerSwipeSource }
	| { readonly type: 'area-disabled'; readonly area: BrnDrawerSwipeAreaKey }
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
	| { readonly type: 'open-drawer'; readonly trigger: BrnTriggerId; readonly input: BrnPressInput }
	| { readonly type: 'close-drawer' };

export interface BrnDrawerSwipeAreaStep {
	readonly state: BrnDrawerSwipeAreaState;
	readonly commands: readonly BrnDrawerSwipeAreaCommand[];
}

type Swiping = Extract<BrnDrawerSwipeAreaState, { readonly kind: 'swiping' }>;

const IDLE: BrnDrawerSwipeAreaState = { kind: 'idle' };

export function brnInitialDrawerSwipeArea(): BrnDrawerSwipeAreaState {
	return IDLE;
}

function offsetOf(origin: BrnDrawerPoint, pointer: BrnDrawerPointerSample): BrnDrawerPoint {
	return { x: brnPx(pointer.clientX - origin.x), y: brnPx(pointer.clientY - origin.y) };
}

function press(event: Extract<BrnDrawerSwipeAreaEvent, { readonly type: 'area-pressed' }>): BrnDrawerSwipeAreaStep {
	const origin = { x: event.pointer.clientX, y: event.pointer.clientY };
	const start = { offset: { x: brnPx(0), y: brnPx(0) }, time: event.pointer.time };
	return {
		state: {
			kind: 'swiping',
			area: event.area,
			trigger: event.trigger,
			source: event.source,
			input: event.input,
			direction: event.direction,
			origin,
			startTime: event.pointer.time,
			offset: start.offset,
			track: brnDrawerStartTrack(start),
			axis: 'unlocked',
			scroll: brnDrawerSwipeAreaStartScroll(event.scroller),
			closed: { kind: 'unresolved' },
			opened: false,
		},
		commands: [{ type: 'guard-swipe-started', area: event.area }],
	};
}

function closedAfter(
	state: Swiping,
	transform: BrnDrawerSwipeAreaTransformReading,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaClosedOffset {
	return context.open
		? brnDrawerSwipeAreaResolveClosed(state.closed, transform, state.direction, context)
		: state.closed;
}

function move(
	state: Swiping,
	event: Extract<BrnDrawerSwipeAreaEvent, { readonly type: 'area-moved' }>,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	const { source, pointer } = event;
	if (!brnDrawerSameSource(source, state.source)) {
		return { state, commands: [] };
	}
	const offset = offsetOf(state.origin, pointer);
	const axis = brnDrawerSwipeAreaLocked(state.axis, state.direction, offset);
	const scroll = brnDrawerSwipeAreaScrollAfterMove({
		scroll: state.scroll,
		direction: state.direction,
		crossAxis: axis === 'cross-axis',
		previous: state.offset,
		offset,
		scrollEdge: event.scrollEdge,
	});
	if (scroll === 'scroller-in-control') {
		return { state: { ...state, offset, axis }, commands: [] };
	}
	const track = brnDrawerRecordSample(state.track, { offset, time: pointer.time });
	const closed = closedAfter(state, event.popupTransform, context);
	const moved: Swiping = { ...state, offset, axis, scroll, closed, track };
	const opening =
		axis === 'open-axis' &&
		!state.opened &&
		!context.open &&
		brnDrawerDisplacement(state.direction, offset.x, offset.y) >= BRN_DRAWER_SWIPE_OPEN_START;
	return opening
		? {
				state: { ...moved, opened: true },
				commands: [{ type: 'open-drawer', trigger: state.trigger, input: state.input }],
			}
		: { state: moved, commands: [] };
}

function finished(state: Swiping): BrnDrawerSwipeAreaStep {
	return { state: IDLE, commands: [{ type: 'guard-swipe-finished', area: state.area }] };
}

function releaseChange(
	opens: boolean,
	state: Swiping,
	context: BrnDrawerSwipeAreaContext,
): readonly BrnDrawerSwipeAreaCommand[] {
	if (opens) {
		return context.open ? [] : [{ type: 'open-drawer', trigger: state.trigger, input: state.input }];
	}
	return state.opened && context.open ? [{ type: 'close-drawer' }] : [];
}

function release(
	state: Swiping,
	source: BrnDrawerSwipeSource,
	pointer: BrnDrawerPointerSample,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	if (!brnDrawerSameSource(source, state.source)) {
		return { state, commands: [] };
	}
	if (state.scroll === 'scroller-in-control') {
		return finished(state);
	}
	const offset = offsetOf(state.origin, pointer);
	const axis = brnDrawerSwipeAreaLocked(state.axis, state.direction, offset);
	const motion = brnDrawerReleaseMotion(state.startTime, state.track, { offset, time: pointer.time });
	const displacement = brnDrawerDisplacement(state.direction, offset.x, offset.y);
	const velocity = brnDrawerDisplacement(state.direction, motion.releaseVelocity.x, motion.releaseVelocity.y);
	const opens =
		axis === 'open-axis' &&
		displacement > 0 &&
		(displacement >= brnDrawerSwipeOpenThreshold(brnDrawerSwipeAreaPopupSize(state.direction, context)) ||
			velocity >= BRN_DRAWER_SWIPE_OPEN_VELOCITY);
	return {
		state: IDLE,
		commands: [...releaseChange(opens, state, context), { type: 'guard-swipe-finished', area: state.area }],
	};
}

function whileSwiping(
	state: Swiping,
	event: BrnDrawerSwipeAreaEvent,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	switch (event.type) {
		case 'area-pressed': {
			return { state, commands: [] };
		}
		case 'area-moved': {
			return move(state, event, context);
		}
		case 'area-released':
		case 'area-moved-unpressed': {
			return release(state, event.source, event.pointer, context);
		}
		case 'area-cancelled':
		case 'area-moved-other-button': {
			return brnDrawerSameSource(event.source, state.source) ? finished(state) : { state, commands: [] };
		}
		case 'area-disabled': {
			return event.area === state.area ? finished(state) : { state, commands: [] };
		}
		case 'area-popup-mounted': {
			return { state: { ...state, closed: closedAfter(state, event.popupTransform, context) }, commands: [] };
		}
	}
}

function whileIdle(event: BrnDrawerSwipeAreaEvent, context: BrnDrawerSwipeAreaContext): BrnDrawerSwipeAreaStep {
	switch (event.type) {
		case 'area-pressed': {
			return context.open ? { state: IDLE, commands: [] } : press(event);
		}
		case 'area-moved':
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
		case 'swiping': {
			return whileSwiping(state, event, context);
		}
	}
}
