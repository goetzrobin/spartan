import { type BrnDrawerPoint, brnDrawerAttribute, brnDrawerDisplacement } from './brn-drawer-gesture';
import type { BrnDrawerPointerSample, BrnDrawerSwipeDirection, BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnDrawerSameSource } from './brn-drawer-step-helpers';

export type BrnDrawerTouchScroll = 'no-scroller' | 'scroller-in-control' | 'scroller-yielded';

type BrnDrawerTouchStartScroll = Exclude<BrnDrawerTouchScroll, 'scroller-yielded'>;

type BrnDrawerTouchSwipeScroll = Exclude<BrnDrawerTouchScroll, 'scroller-in-control'>;

interface BrnDrawerTouchTrack {
	readonly source: BrnDrawerSwipeSource;
	readonly origin: BrnDrawerPoint;
	readonly last: BrnDrawerPoint;
}

export type BrnDrawerTouchState =
	| { readonly kind: 'idle' }
	| ({ readonly kind: 'pending-slop'; readonly scroll: BrnDrawerTouchStartScroll } & BrnDrawerTouchTrack)
	| ({ readonly kind: 'scroller-in-control' } & BrnDrawerTouchTrack)
	| ({ readonly kind: 'swiping'; readonly scroll: BrnDrawerTouchSwipeScroll } & BrnDrawerTouchTrack)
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
	| ({ readonly type: 'press-attributed-swipe' } & BrnDrawerTouchSwipeSample)
	| ({ readonly type: 'drive-swipe' } & BrnDrawerTouchSwipeSample)
	| ({ readonly type: 'release-swipe'; readonly cause: BrnDrawerTouchReleaseCause } & BrnDrawerTouchSwipeSample)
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

type PendingSlop = Extract<BrnDrawerTouchState, { readonly kind: 'pending-slop' }>;
type ScrollerInControl = Extract<BrnDrawerTouchState, { readonly kind: 'scroller-in-control' }>;
type Swiping = Extract<BrnDrawerTouchState, { readonly kind: 'swiping' }>;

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
	if (target.kind === 'ignored' || !target.pressesPopup || !context.swipeEnabled) return IDLE;
	const track = { source, origin: point, last: point };
	if (target.crossAxisTarget) {
		return { kind: 'pending-slop', scroll: target.scroller ? 'scroller-in-control' : 'no-scroller', ...track };
	}
	return target.scroller
		? { kind: 'scroller-in-control', ...track }
		: { kind: 'swiping', scroll: 'no-scroller', ...track };
}

function abandoned(state: BrnDrawerTouchState): readonly BrnDrawerTouchCommand[] {
	return state.kind === 'swiping' ? [{ type: 'cancel-swipe', source: state.source }] : [];
}

function started(
	state: BrnDrawerTouchState,
	event: Extract<BrnDrawerTouchEvent, { readonly type: 'touch-started' }>,
	context: BrnDrawerTouchContext,
): BrnDrawerTouchStep {
	const next = tracked(event.source, pointOf(event.sample), event.target, context);
	const ended = abandoned(state);
	if (next.kind !== 'swiping') return { state: next, commands: ended, result: NONE };
	const pressed: BrnDrawerTouchCommand = { type: 'press-swipe', source: event.source, pointer: event.sample };
	return { state: next, commands: [...ended, pressed], result: NONE };
}

function driven(state: Swiping, move: BrnDrawerTouchMove, prevent: boolean): BrnDrawerTouchStep {
	const moved: BrnDrawerTouchCommand = { type: 'drive-swipe', source: move.source, pointer: move.sample };
	return { state, commands: [moved], result: { kind: 'drive', prevent } };
}

function alongSinceLast(state: BrnDrawerTouchTrack, point: BrnDrawerPoint, context: BrnDrawerTouchContext): number {
	return brnDrawerDisplacement(context.swipeDirection, point.x - state.last.x, point.y - state.last.y);
}

function swiped(state: Swiping, move: BrnDrawerTouchMove, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	const point = pointOf(move.sample);
	const moved: Swiping = { ...state, last: point };
	if (state.scroll === 'no-scroller') return driven(moved, move, move.cancelable);
	if (move.scroller.kind !== 'overflowing') return stay(moved, { kind: 'block', prevent: move.cancelable });
	return driven(moved, move, alongSinceLast(state, point, context) !== 0 && move.cancelable);
}

function originAtYield(state: ScrollerInControl, move: BrnDrawerTouchMove): BrnDrawerPointerSample {
	return { clientX: state.origin.x, clientY: state.origin.y, time: move.sample.time };
}

function yielded(state: ScrollerInControl, move: BrnDrawerTouchMove): BrnDrawerTouchStep {
	const swiping: Swiping = { ...state, kind: 'swiping', scroll: 'scroller-yielded', last: pointOf(move.sample) };
	const pressed: BrnDrawerTouchCommand = {
		type: 'press-swipe',
		source: state.source,
		pointer: originAtYield(state, move),
	};
	const step = driven(swiping, move, true);
	return { ...step, commands: [pressed, ...step.commands] };
}

function held(state: ScrollerInControl, move: BrnDrawerTouchMove, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	const point = pointOf(move.sample);
	const moved: ScrollerInControl = { ...state, last: point };
	if (move.scroller.kind !== 'overflowing') return stay(moved, { kind: 'block', prevent: move.cancelable });
	const delta = alongSinceLast(state, point, context);
	const yields = move.cancelable && delta > 0 && move.scroller.atSwipeEdge;
	return yields ? yielded(state, move) : stay(moved, LEAVE);
}

function pressedAtAttribution(state: PendingSlop, move: BrnDrawerTouchMove): BrnDrawerTouchStep {
	const point = pointOf(move.sample);
	const swiping: Swiping = { kind: 'swiping', scroll: 'no-scroller', source: state.source, origin: point, last: point };
	const pressed: BrnDrawerTouchCommand = { type: 'press-attributed-swipe', source: state.source, pointer: move.sample };
	const step = driven(swiping, move, true);
	return { ...step, commands: [pressed, ...step.commands] };
}

function arbitrated(state: PendingSlop, move: BrnDrawerTouchMove, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	const yieldedToScroll: BrnDrawerTouchState = { kind: 'yielded-to-scroll', source: state.source };
	if (!move.cancelable) return stay(yieldedToScroll, LEAVE);
	const point = pointOf(move.sample);
	switch (brnDrawerAttribute(context.swipeDirection, point.x - state.origin.x, point.y - state.origin.y)) {
		case 'cross-axis': {
			return stay(yieldedToScroll, LEAVE);
		}
		case 'unattributed': {
			return stay({ ...state, last: point }, LEAVE);
		}
		case 'drawer-axis': {
			if (state.scroll === 'no-scroller') return pressedAtAttribution(state, move);
			return held(
				{ kind: 'scroller-in-control', source: state.source, origin: state.origin, last: state.last },
				move,
				context,
			);
		}
	}
}

function steered(
	state: PendingSlop | ScrollerInControl | Swiping,
	move: BrnDrawerTouchMove,
	context: BrnDrawerTouchContext,
): BrnDrawerTouchStep {
	switch (state.kind) {
		case 'pending-slop': {
			return arbitrated(state, move, context);
		}
		case 'scroller-in-control': {
			return held(state, move, context);
		}
		case 'swiping': {
			return swiped(state, move, context);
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
		case 'scroller-in-control':
		case 'swiping': {
			if (move.fingers === 2 || move.selectsText || !context.swipeEnabled) {
				return stay({ ...state, last: pointOf(move.sample) }, LEAVE);
			}
			return steered(state, move, context);
		}
	}
}

function releasedBy(
	state: Swiping,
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
	return { state: IDLE, commands: state.kind === 'swiping' ? [releasedBy(state, event)] : [], result: NONE };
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
