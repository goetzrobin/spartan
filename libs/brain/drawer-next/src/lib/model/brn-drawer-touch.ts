import { type BrnDrawerPoint, brnDrawerAttribute, brnDrawerDisplacement } from './brn-drawer-gesture';
import type {
	BrnDrawerPointerSample,
	BrnDrawerSwipeDirection,
	BrnDrawerSwipeSource,
	BrnDrawerSwipeUnclaimedReason,
} from './brn-drawer-model';
import { brnDrawerSameSource } from './brn-drawer-step-helpers';

export type BrnDrawerTouchScroll = 'no-scroller' | 'scroller-in-control' | 'scroller-yielded';

type BrnDrawerTouchStartScroll = Exclude<BrnDrawerTouchScroll, 'scroller-yielded'>;

export type BrnDrawerTouchClaim = 'drawer-pressed' | 'drawer-not-pressed';

export type BrnDrawerTouchState =
	| { readonly kind: 'idle' }
	| {
			readonly kind: 'pending-slop';
			readonly source: BrnDrawerSwipeSource;
			readonly origin: BrnDrawerPoint;
			readonly last: BrnDrawerPoint;
			readonly scroll: BrnDrawerTouchStartScroll;
			readonly claim: BrnDrawerTouchClaim;
	  }
	| {
			readonly kind: 'on-drawer-axis';
			readonly source: BrnDrawerSwipeSource;
			readonly origin: BrnDrawerPoint;
			readonly last: BrnDrawerPoint;
			readonly scroll: BrnDrawerTouchScroll;
			readonly claim: BrnDrawerTouchClaim;
	  }
	| {
			readonly kind: 'yielded-to-scroll';
			readonly source: BrnDrawerSwipeSource;
			readonly claim: BrnDrawerTouchClaim;
	  };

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
	| { readonly type: 'touch-ended'; readonly source: BrnDrawerSwipeSource; readonly sample: BrnDrawerPointerSample }
	| { readonly type: 'touch-cancelled'; readonly source: BrnDrawerSwipeSource };

export type BrnDrawerTouchOutsideEvent = never;

interface BrnDrawerTouchSwipeSample {
	readonly source: BrnDrawerSwipeSource;
	readonly pointer: BrnDrawerPointerSample;
}

export type BrnDrawerTouchReleaseCause = 'tracked-touch-ended' | 'other-touch-ended';

export type BrnDrawerTouchCommand =
	| ({ readonly type: 'press-swipe' } & BrnDrawerTouchSwipeSample)
	| ({ readonly type: 'drive-swipe' } & BrnDrawerTouchSwipeSample)
	| ({ readonly type: 'release-swipe'; readonly cause: BrnDrawerTouchReleaseCause } & BrnDrawerTouchSwipeSample)
	| {
			readonly type: 'leave-swipe-unclaimed';
			readonly source: BrnDrawerSwipeSource;
			readonly reason: BrnDrawerSwipeUnclaimedReason;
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

type OnDrawerAxis = Extract<BrnDrawerTouchState, { readonly kind: 'on-drawer-axis' }>;
type PendingSlop = Extract<BrnDrawerTouchState, { readonly kind: 'pending-slop' }>;

const NONE: BrnDrawerTouchResult = { kind: 'none' };
const LEAVE: BrnDrawerTouchResult = { kind: 'leave' };
const IDLE: BrnDrawerTouchState = { kind: 'idle' };

export function brnInitialDrawerTouchState(): BrnDrawerTouchState {
	return IDLE;
}

function pointOf(sample: BrnDrawerPointerSample): BrnDrawerPoint {
	return { x: sample.clientX, y: sample.clientY };
}

function stay(state: BrnDrawerTouchState, result: BrnDrawerTouchResult): BrnDrawerTouchStep {
	return { state, commands: [], result };
}

function tracked(
	source: BrnDrawerSwipeSource,
	point: BrnDrawerPoint,
	target: BrnDrawerTouchTarget,
	context: BrnDrawerTouchContext,
): BrnDrawerTouchState {
	if (target.kind === 'ignored' || !target.pressesPopup || !context.swipeEnabled) return { kind: 'idle' };
	const scroll = target.scroller ? 'scroller-in-control' : 'no-scroller';
	const claim = target.scroller ? 'drawer-not-pressed' : 'drawer-pressed';
	return target.crossAxisTarget
		? { kind: 'pending-slop', source, origin: point, last: point, scroll, claim }
		: { kind: 'on-drawer-axis', source, origin: point, last: point, scroll, claim };
}

function abandoned(state: BrnDrawerTouchState): readonly BrnDrawerTouchCommand[] {
	if (state.kind === 'idle' || state.claim === 'drawer-not-pressed') return [];
	return [{ type: 'cancel-swipe', source: state.source }];
}

function started(
	state: BrnDrawerTouchState,
	event: Extract<BrnDrawerTouchEvent, { readonly type: 'touch-started' }>,
	context: BrnDrawerTouchContext,
): BrnDrawerTouchStep {
	const next = tracked(event.source, pointOf(event.sample), event.target, context);
	const ended = abandoned(state);
	if (next.kind === 'idle' || next.claim === 'drawer-not-pressed')
		return { state: next, commands: ended, result: NONE };
	const pressed: BrnDrawerTouchCommand = { type: 'press-swipe', source: event.source, pointer: event.sample };
	return { state: next, commands: [...ended, pressed], result: NONE };
}

function driven(state: BrnDrawerTouchState, move: BrnDrawerTouchMove, prevent: boolean): BrnDrawerTouchStep {
	const moved: BrnDrawerTouchCommand = { type: 'drive-swipe', source: move.source, pointer: move.sample };
	return { state, commands: [moved], result: { kind: 'drive', prevent } };
}

function scrolled(state: OnDrawerAxis, move: BrnDrawerTouchMove, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	const point = pointOf(move.sample);
	const moved: OnDrawerAxis = { ...state, last: point };
	if (state.scroll === 'no-scroller') return driven(moved, move, move.cancelable);
	if (move.scroller.kind !== 'overflowing') return stay(moved, { kind: 'block', prevent: move.cancelable });
	const delta = brnDrawerDisplacement(context.swipeDirection, point.x - state.last.x, point.y - state.last.y);
	if (delta === 0) {
		return state.scroll === 'scroller-yielded' ? driven(moved, move, false) : stay(moved, LEAVE);
	}
	if (state.scroll === 'scroller-yielded') return driven(moved, move, move.cancelable);
	const yields = move.cancelable && delta > 0 && move.scroller.atSwipeEdge;
	return yields ? yielded({ ...moved, scroll: 'scroller-yielded', claim: 'drawer-pressed' }, move) : stay(moved, LEAVE);
}

function originAtYield(state: OnDrawerAxis, move: BrnDrawerTouchMove): BrnDrawerPointerSample {
	return { clientX: state.origin.x, clientY: state.origin.y, time: move.sample.time };
}

function yielded(state: OnDrawerAxis, move: BrnDrawerTouchMove): BrnDrawerTouchStep {
	const pressed: BrnDrawerTouchCommand = {
		type: 'press-swipe',
		source: state.source,
		pointer: originAtYield(state, move),
	};
	const step = driven(state, move, true);
	return { ...step, commands: [pressed, ...step.commands] };
}

function arbitrated(state: PendingSlop, move: BrnDrawerTouchMove, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	if (!move.cancelable) return stay({ kind: 'yielded-to-scroll', source: state.source, claim: state.claim }, LEAVE);
	const point = pointOf(move.sample);
	switch (brnDrawerAttribute(context.swipeDirection, point.x - state.origin.x, point.y - state.origin.y)) {
		case 'cross-axis': {
			return stay({ kind: 'yielded-to-scroll', source: state.source, claim: state.claim }, LEAVE);
		}
		case 'unattributed': {
			return stay({ ...state, last: point }, LEAVE);
		}
		case 'drawer-axis': {
			return scrolled({ ...state, kind: 'on-drawer-axis' }, move, context);
		}
	}
}

function moved(
	state: BrnDrawerTouchState,
	move: BrnDrawerTouchMove,
	context: BrnDrawerTouchContext,
): BrnDrawerTouchStep {
	switch (state.kind) {
		case 'idle':
		case 'yielded-to-scroll': {
			return stay(state, LEAVE);
		}
		case 'pending-slop':
		case 'on-drawer-axis': {
			if (move.fingers === 2 || move.selectsText || !context.swipeEnabled) {
				return stay({ ...state, last: pointOf(move.sample) }, LEAVE);
			}
			return state.kind === 'pending-slop' ? arbitrated(state, move, context) : scrolled(state, move, context);
		}
	}
}

function unclaimed(source: BrnDrawerSwipeSource, reason: BrnDrawerSwipeUnclaimedReason): BrnDrawerTouchCommand {
	return { type: 'leave-swipe-unclaimed', source, reason };
}

function releasedBy(
	state: OnDrawerAxis,
	event: Extract<BrnDrawerTouchEvent, { readonly type: 'touch-ended' }>,
): BrnDrawerTouchCommand {
	if (brnDrawerSameSource(event.source, state.source)) {
		return { type: 'release-swipe', cause: 'tracked-touch-ended', source: state.source, pointer: event.sample };
	}
	const pointer = { clientX: state.last.x, clientY: state.last.y, time: event.sample.time };
	return { type: 'release-swipe', cause: 'other-touch-ended', source: state.source, pointer };
}

function ended(
	state: BrnDrawerTouchState,
	event: Extract<BrnDrawerTouchEvent, { readonly type: 'touch-ended' }>,
): BrnDrawerTouchStep {
	if (state.kind === 'idle' || state.claim === 'drawer-not-pressed') return { state: IDLE, commands: [], result: NONE };
	switch (state.kind) {
		case 'pending-slop': {
			return { state: IDLE, commands: [unclaimed(state.source, 'unattributed')], result: NONE };
		}
		case 'yielded-to-scroll': {
			return { state: IDLE, commands: [unclaimed(state.source, 'yielded-to-scroll')], result: NONE };
		}
		case 'on-drawer-axis': {
			return { state: IDLE, commands: [releasedBy(state, event)], result: NONE };
		}
	}
}

function cancelled(state: BrnDrawerTouchState): BrnDrawerTouchStep {
	return { state: IDLE, commands: abandoned(state), result: NONE };
}

export function nextBrnDrawerTouchState(
	state: BrnDrawerTouchState,
	event: BrnDrawerTouchEvent,
	context: BrnDrawerTouchContext,
): BrnDrawerTouchStep {
	switch (event.type) {
		case 'touch-started': {
			return started(state, event, context);
		}
		case 'touch-moved': {
			return moved(state, event, context);
		}
		case 'touch-ended': {
			return ended(state, event);
		}
		case 'touch-cancelled': {
			return cancelled(state);
		}
	}
}
