import type { BrnPointerType } from '@spartan-ng/brain/core/pure';
import { type BrnDrawerPoint, brnDrawerAttribute, brnDrawerDisplacement } from './brn-drawer-gesture';
import type { BrnDrawerPointerSample, BrnDrawerSwipeBaseline, BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnDrawerSameSource } from './brn-drawer-step-helpers';
import type {
	BrnDrawerTouchCommand,
	BrnDrawerTouchContext,
	BrnDrawerTouchEvent,
	BrnDrawerTouchMove,
	BrnDrawerTouchResult,
	BrnDrawerTouchState,
	BrnDrawerTouchStep,
	BrnDrawerTouchTarget,
} from './brn-drawer-touch-model';

type OnDrawerAxis = Extract<BrnDrawerTouchState, { readonly kind: 'on-drawer-axis' }>;
type PendingSlop = Extract<BrnDrawerTouchState, { readonly kind: 'pending-slop' }>;
type OutsidePopup = Extract<BrnDrawerTouchState, { readonly kind: 'outside-popup' }>;

const NONE: BrnDrawerTouchResult = { kind: 'none' };
const LEAVE: BrnDrawerTouchResult = { kind: 'leave' };
const IDLE: BrnDrawerTouchState = { kind: 'idle' };
const AFTER_PEN_PRESS: BrnDrawerTouchState = { kind: 'after-pen-press' };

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
	if (target.kind === 'ignored' || !context.swipeEnabled) return IDLE;
	if (!target.pressesPopup) return { kind: 'outside-popup', source };
	const scroll = target.scroller ? 'scroller-in-control' : 'no-scroller';
	const claim = target.scroller ? 'drawer-not-pressed' : 'drawer-pressed';
	return target.crossAxisTarget
		? { kind: 'pending-slop', source, origin: point, last: point, scroll }
		: { kind: 'on-drawer-axis', source, origin: point, last: point, scroll, claim };
}

function pressed(state: BrnDrawerTouchState): state is OnDrawerAxis {
	return state.kind === 'on-drawer-axis' && state.claim === 'drawer-pressed';
}

function abandoned(state: BrnDrawerTouchState): readonly BrnDrawerTouchCommand[] {
	return pressed(state) ? [{ type: 'cancel-swipe', source: state.source }] : [];
}

function started(
	state: BrnDrawerTouchState,
	event: Extract<BrnDrawerTouchEvent, { readonly type: 'touch-started' }>,
	context: BrnDrawerTouchContext,
): BrnDrawerTouchStep {
	if (state.kind === 'after-pen-press') return { state: IDLE, commands: [], result: NONE };
	const next = tracked(event.source, pointOf(event.sample), event.target, context);
	const ended = abandoned(state);
	if (!pressed(next)) return { state: next, commands: ended, result: NONE };
	const press: BrnDrawerTouchCommand = {
		type: 'press-swipe',
		baseline: 'first-move',
		source: event.source,
		pointer: event.sample,
	};
	return { state: next, commands: [...ended, press], result: NONE };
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

function pressedAt(
	state: OnDrawerAxis,
	move: BrnDrawerTouchMove,
	pointer: BrnDrawerPointerSample,
	prevent: boolean,
	baseline: BrnDrawerSwipeBaseline,
): BrnDrawerTouchStep {
	const press: BrnDrawerTouchCommand = { type: 'press-swipe', baseline, source: state.source, pointer };
	const step = driven(state, move, prevent);
	return { ...step, commands: [press, ...step.commands] };
}

function yielded(state: OnDrawerAxis, move: BrnDrawerTouchMove): BrnDrawerTouchStep {
	return pressedAt(state, move, originAtYield(state, move), true, 'press');
}

function entered(state: OutsidePopup, move: BrnDrawerTouchMove): BrnDrawerTouchStep {
	if (!move.pressesPopup) return stay(state, LEAVE);
	const point = pointOf(move.sample);
	const axis: OnDrawerAxis = {
		kind: 'on-drawer-axis',
		source: state.source,
		origin: point,
		last: point,
		scroll: 'no-scroller',
		claim: 'drawer-pressed',
	};
	return pressedAt(axis, move, move.sample, move.cancelable, 'first-move');
}

function claimed(state: PendingSlop, move: BrnDrawerTouchMove, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	if (state.scroll === 'scroller-in-control') {
		return scrolled({ ...state, kind: 'on-drawer-axis', claim: 'drawer-not-pressed' }, move, context);
	}
	const point = pointOf(move.sample);
	const axis: OnDrawerAxis = { ...state, kind: 'on-drawer-axis', last: point, claim: 'drawer-pressed' };
	return pressedAt(axis, move, move.sample, move.cancelable, 'first-move');
}

function arbitrated(state: PendingSlop, move: BrnDrawerTouchMove, context: BrnDrawerTouchContext): BrnDrawerTouchStep {
	if (!move.cancelable) return stay({ kind: 'yielded-to-scroll', source: state.source }, LEAVE);
	const point = pointOf(move.sample);
	switch (brnDrawerAttribute(context.swipeDirection, point.x - state.origin.x, point.y - state.origin.y)) {
		case 'cross-axis': {
			return stay({ kind: 'yielded-to-scroll', source: state.source }, LEAVE);
		}
		case 'unattributed': {
			return stay({ ...state, last: point }, LEAVE);
		}
		case 'drawer-axis': {
			return claimed(state, move, context);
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
		case 'after-pen-press':
		case 'yielded-to-scroll': {
			return stay(state, LEAVE);
		}
		case 'outside-popup': {
			if (
				move.fingers === 2 ||
				move.selectsText ||
				!brnDrawerSameSource(move.source, state.source) ||
				!context.swipeEnabled
			) {
				return stay(state, LEAVE);
			}
			return entered(state, move);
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
	return { state: IDLE, commands: pressed(state) ? [releasedBy(state, event)] : [], result: NONE };
}

function cancelled(
	state: BrnDrawerTouchState,
	event: Extract<BrnDrawerTouchEvent, { readonly type: 'touch-cancelled' }>,
): BrnDrawerTouchStep {
	if (!pressed(state)) return { state: IDLE, commands: [], result: NONE };
	const pointer = { clientX: state.last.x, clientY: state.last.y, time: event.sample.time };
	const released: BrnDrawerTouchCommand = {
		type: 'release-swipe',
		cause: 'touch-cancelled',
		source: state.source,
		pointer,
	};
	return { state: IDLE, commands: [released], result: NONE };
}

function pointerPressed(state: BrnDrawerTouchState, pointerType: BrnPointerType): BrnDrawerTouchStep {
	switch (state.kind) {
		case 'idle':
		case 'after-pen-press': {
			return stay(pointerType === 'pen' ? AFTER_PEN_PRESS : IDLE, NONE);
		}
		case 'outside-popup':
		case 'pending-slop':
		case 'on-drawer-axis':
		case 'yielded-to-scroll': {
			return stay(state, NONE);
		}
	}
}

function pointerEnded(state: BrnDrawerTouchState): BrnDrawerTouchStep {
	return stay(state.kind === 'after-pen-press' ? IDLE : state, NONE);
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
			return cancelled(state, event);
		}
		case 'pointer-pressed': {
			return pointerPressed(state, event.pointerType);
		}
		case 'pointer-ended': {
			return pointerEnded(state);
		}
	}
}
