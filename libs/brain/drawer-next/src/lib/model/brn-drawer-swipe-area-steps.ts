import { type BrnMs, brnPx } from '@spartan-ng/brain/core/pure';
import {
	BRN_DRAWER_NO_OFFSET,
	type BrnDrawerPoint,
	brnDrawerAttribute,
	brnDrawerDisplacement,
	brnDrawerDragOffset,
	brnDrawerDragToward,
	brnDrawerRecordSample,
	brnDrawerReleaseMotion,
	brnDrawerStartTrack,
} from './brn-drawer-gesture';
import type { BrnDrawerPointerSample, BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnDrawerSameSource, brnDrawerTracksSource } from './brn-drawer-step-helpers';
import type {
	BrnDrawerSwipeAreaCommand,
	BrnDrawerSwipeAreaContext,
	BrnDrawerSwipeAreaEvent,
	BrnDrawerSwipeAreaHeld,
	BrnDrawerSwipeAreaKey,
	BrnDrawerSwipeAreaPress,
	BrnDrawerSwipeAreaShown,
	BrnDrawerSwipeAreaState,
	BrnDrawerSwipeAreaStep,
} from './brn-drawer-swipe-area';
import {
	type BrnDrawerSwipeAreaTransformReading,
	brnDrawerSwipeAreaPopupSize,
	brnDrawerSwipeAreaResolveClosed,
	brnDrawerSwipeOpenThreshold,
} from './brn-drawer-swipe-area-geometry';
import { brnDrawerSwipeAreaYieldsAtEdge } from './brn-drawer-swipe-area-scroll';

export const BRN_DRAWER_SWIPE_OPEN_VELOCITY = 0.1;
export const BRN_DRAWER_SWIPE_OPEN_START = 1;

type Swiping = Extract<BrnDrawerSwipeAreaState, { readonly kind: 'swiping' }>;
type Awaiting = Extract<
	BrnDrawerSwipeAreaState,
	{ readonly kind: 'awaiting-axis' | 'awaiting-scroll-edge' | 'awaiting-clear-point' }
>;
type Pressed = Extract<BrnDrawerSwipeAreaEvent, { readonly type: 'area-pressed' }>;
type Moved = Extract<BrnDrawerSwipeAreaEvent, { readonly type: 'area-moved' }>;

const IDLE: BrnDrawerSwipeAreaState = { kind: 'idle' };

function unchanged(state: BrnDrawerSwipeAreaState): BrnDrawerSwipeAreaStep {
	return { state, commands: [] };
}

function pointOf(pointer: BrnDrawerPointerSample): BrnDrawerPoint {
	return { x: pointer.clientX, y: pointer.clientY };
}

function offsetOf(origin: BrnDrawerPoint, pointer: BrnDrawerPointerSample): BrnDrawerPoint {
	return { x: brnPx(pointer.clientX - origin.x), y: brnPx(pointer.clientY - origin.y) };
}

function pressOf(state: BrnDrawerSwipeAreaPress): BrnDrawerSwipeAreaPress {
	const { area, trigger, source, input, direction, origin, startTime, offset } = state;
	return { area, trigger, source, input, direction, origin, startTime, offset };
}

function swiping(press: BrnDrawerSwipeAreaPress): Swiping {
	return {
		...press,
		kind: 'swiping',
		track: brnDrawerStartTrack({ offset: BRN_DRAWER_NO_OFFSET, time: press.startTime }),
		phase: 'unlocked',
		shown: { kind: 'none' },
		closed: { kind: 'unresolved' },
	};
}

function held(event: Pressed): BrnDrawerSwipeAreaHeld {
	const press: BrnDrawerSwipeAreaPress = {
		area: event.area,
		trigger: event.trigger,
		source: event.source,
		input: event.input,
		direction: event.direction,
		origin: pointOf(event.pointer),
		startTime: event.pointer.time,
		offset: BRN_DRAWER_NO_OFFSET,
	};
	const ready: BrnDrawerSwipeAreaHeld = event.overControl ? { ...press, kind: 'awaiting-clear-point' } : swiping(press);
	switch (event.scroller.kind) {
		case 'not-observed': {
			return ready;
		}
		case 'observed': {
			const { overflowing, crossAxisTarget } = event.scroller;
			if (crossAxisTarget) return { ...press, kind: 'awaiting-axis', overScroller: overflowing };
			return overflowing ? { ...press, kind: 'awaiting-scroll-edge' } : ready;
		}
	}
}

function guardChange(
	before: BrnDrawerSwipeAreaState,
	after: BrnDrawerSwipeAreaHeld,
): readonly BrnDrawerSwipeAreaCommand[] {
	const was = before.kind === 'swiping';
	const is = after.kind === 'swiping';
	if (was === is) return [];
	return [{ type: is ? 'guard-swipe-started' : 'guard-swipe-finished', area: after.area }];
}

function shownBy(state: Swiping): BrnDrawerSwipeAreaShown {
	return state.phase === 'unlocked' ? state.shown : { kind: 'kept', offset: state.offset };
}

function pressReplaces(state: BrnDrawerSwipeAreaHeld, event: Pressed): boolean {
	const anotherFinger = state.source.kind === 'touch' && event.source.kind === 'touch' && state.area === event.area;
	return anotherFinger || (state.kind === 'awaiting-clear-point' && state.source.kind === 'pointer');
}

export function brnDrawerSwipeAreaPressed(state: BrnDrawerSwipeAreaState, event: Pressed): BrnDrawerSwipeAreaStep {
	const next = held(event);
	if (state.kind === 'idle') return { state: next, commands: guardChange(state, next) };
	if (!pressReplaces(state, event)) return unchanged(state);
	if (state.kind !== 'swiping') return { state: next, commands: guardChange(state, next) };
	return unchanged(next.kind === 'swiping' ? { ...next, closed: state.closed, shown: shownBy(state) } : state);
}

function dragged(
	state: Swiping,
	pointer: BrnDrawerPointerSample,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	const { direction } = state;
	const offset = offsetOf(state.origin, pointer);
	const takes = state.phase !== 'unlocked' || brnDrawerDragToward(direction, false, offset) === direction;
	const sample = { offset: brnDrawerDragOffset(direction, false, offset), time: pointer.time };
	const next: Swiping = {
		...state,
		offset,
		phase: state.phase === 'unlocked' && takes ? 'open-axis' : state.phase,
		shown: takes ? { kind: 'none' } : state.shown,
		track: brnDrawerRecordSample(state.track, sample),
	};
	const opening =
		takes &&
		state.phase !== 'opened' &&
		!context.open &&
		brnDrawerDisplacement(direction, offset.x, offset.y) >= BRN_DRAWER_SWIPE_OPEN_START;
	return opening
		? {
				state: { ...next, phase: 'opened' },
				commands: [{ type: 'open-drawer', trigger: state.trigger, input: state.input }],
			}
		: unchanged(next);
}

function startOf(state: Awaiting, pointer: BrnDrawerPointerSample): BrnDrawerSwipeAreaPress {
	const press = pressOf(state);
	return press.source.kind === 'touch' ? press : { ...press, origin: pointOf(pointer), startTime: pointer.time };
}

function begun(state: Awaiting, event: Moved, context: BrnDrawerSwipeAreaContext): BrnDrawerSwipeAreaStep {
	if (event.overControl) return unchanged({ ...pressOf(state), kind: 'awaiting-clear-point' });
	const started = swiping(startOf(state, event.pointer));
	const step = dragged(started, event.pointer, context);
	return { state: step.state, commands: [...guardChange(state, started), ...step.commands] };
}

function atScrollEdge(state: Awaiting, event: Moved, context: BrnDrawerSwipeAreaContext): BrnDrawerSwipeAreaStep {
	const offset = offsetOf(state.origin, event.pointer);
	const along = brnDrawerDisplacement(state.direction, offset.x - state.offset.x, offset.y - state.offset.y);
	return along > 0 && brnDrawerSwipeAreaYieldsAtEdge(event.scrollEdge)
		? begun(state, event, context)
		: unchanged({ ...pressOf(state), kind: 'awaiting-scroll-edge', offset });
}

export function brnDrawerSwipeAreaMoved(
	state: BrnDrawerSwipeAreaHeld,
	event: Moved,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	if (!brnDrawerTracksSource(state.source, event.source)) return unchanged(state);
	switch (state.kind) {
		case 'left-to-browser': {
			return unchanged(state);
		}
		case 'swiping': {
			return dragged(state, event.pointer, context);
		}
		case 'awaiting-scroll-edge': {
			return atScrollEdge(state, event, context);
		}
		case 'awaiting-clear-point': {
			const lost = event.defaultPrevented && state.source.kind === 'pointer';
			return lost ? finished(state) : begun(state, event, context);
		}
		case 'awaiting-axis': {
			const offset = offsetOf(state.origin, event.pointer);
			switch (brnDrawerAttribute(state.direction, offset.x, offset.y)) {
				case 'unattributed': {
					return unchanged(state);
				}
				case 'cross-axis': {
					return unchanged({ kind: 'left-to-browser', area: state.area, source: state.source });
				}
				case 'drawer-axis': {
					return state.overScroller ? atScrollEdge(state, event, context) : begun(state, event, context);
				}
			}
		}
	}
}

function finished(state: BrnDrawerSwipeAreaHeld): BrnDrawerSwipeAreaStep {
	return {
		state: IDLE,
		commands: state.kind === 'swiping' ? [{ type: 'guard-swipe-finished', area: state.area }] : [],
	};
}

function releaseChange(
	opens: boolean,
	state: Swiping,
	context: BrnDrawerSwipeAreaContext,
): readonly BrnDrawerSwipeAreaCommand[] {
	if (opens) {
		return context.open ? [] : [{ type: 'open-drawer', trigger: state.trigger, input: state.input }];
	}
	return state.phase === 'opened' && context.open ? [{ type: 'close-drawer' }] : [];
}

function released(
	state: BrnDrawerSwipeAreaHeld,
	time: BrnMs,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	const end = finished(state);
	if (state.kind !== 'swiping') return end;
	const { direction, startTime, track } = state;
	const offset = brnDrawerDragOffset(direction, false, state.offset);
	const { releaseVelocity } = brnDrawerReleaseMotion(startTime, track, { offset, time });
	const displacement = brnDrawerDisplacement(direction, offset.x, offset.y);
	const velocity = brnDrawerDisplacement(direction, releaseVelocity.x, releaseVelocity.y);
	const opens =
		state.phase !== 'unlocked' &&
		(displacement >= brnDrawerSwipeOpenThreshold(brnDrawerSwipeAreaPopupSize(direction, context)) ||
			velocity >= BRN_DRAWER_SWIPE_OPEN_VELOCITY);
	return { state: end.state, commands: [...releaseChange(opens, state, context), ...end.commands] };
}

export function brnDrawerSwipeAreaEnded(
	state: BrnDrawerSwipeAreaHeld,
	source: BrnDrawerSwipeSource,
	time: BrnMs,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	return brnDrawerTracksSource(state.source, source) ? released(state, time, context) : unchanged(state);
}

export function brnDrawerSwipeAreaMovedUnpressed(
	state: BrnDrawerSwipeAreaHeld,
	source: BrnDrawerSwipeSource,
	pointer: BrnDrawerPointerSample,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	if (!brnDrawerSameSource(source, state.source)) return unchanged(state);
	if (state.kind === 'awaiting-clear-point') return finished(state);
	if (state.kind !== 'swiping') return unchanged(state);
	const move = dragged(state, pointer, context);
	if (move.state.kind !== 'swiping') return move;
	const opening = move.commands.length > 0;
	const release = released(move.state, pointer.time, { ...context, open: context.open || opening });
	return { state: release.state, commands: [...move.commands, ...release.commands] };
}

export function brnDrawerSwipeAreaInterrupted(
	state: BrnDrawerSwipeAreaHeld,
	source: BrnDrawerSwipeSource,
): BrnDrawerSwipeAreaStep {
	return brnDrawerSameSource(source, state.source) ? finished(state) : unchanged(state);
}

export function brnDrawerSwipeAreaDisabled(
	state: BrnDrawerSwipeAreaHeld,
	area: BrnDrawerSwipeAreaKey,
): BrnDrawerSwipeAreaStep {
	return area === state.area ? finished(state) : unchanged(state);
}

export function brnDrawerSwipeAreaPopupMounted(
	state: BrnDrawerSwipeAreaHeld,
	transform: BrnDrawerSwipeAreaTransformReading,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaState {
	if (state.kind !== 'swiping' || !context.open) return state;
	return { ...state, closed: brnDrawerSwipeAreaResolveClosed(state.closed, transform, state.direction, context) };
}
