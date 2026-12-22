import { type BrnMs, type BrnPxPoint, brnPx, brnSwipeDisplacement } from '@spartan-ng/brain/core/pure';
import {
	brnDrawerAttribute,
	brnDrawerDragOffset,
	brnDrawerDragToward,
	brnDrawerRecordSample,
	brnDrawerReleaseMotion,
} from './brn-drawer-gesture';
import type { BrnDrawerPointerSample } from './brn-drawer-model';
import { brnDrawerPointOf, brnDrawerSameSource, brnDrawerTracksSource } from './brn-drawer-step-helpers';
import type {
	BrnDrawerSwipeAreaCommand,
	BrnDrawerSwipeAreaContext,
	BrnDrawerSwipeAreaEvent,
	BrnDrawerSwipeAreaHeld,
	BrnDrawerSwipeAreaKey,
	BrnDrawerSwipeAreaPress,
	BrnDrawerSwipeAreaState,
	BrnDrawerSwipeAreaStep,
	BrnDrawerSwipeAreaTouch,
} from './brn-drawer-swipe-area';
import {
	type BrnDrawerSwipeAreaTransformReading,
	brnDrawerSwipeAreaPopupSize,
	brnDrawerSwipeAreaResolveClosed,
	brnDrawerSwipeOpenThreshold,
} from './brn-drawer-swipe-area-geometry';
import {
	type BrnDrawerSwipeAreaSwiping as Swiping,
	brnDrawerSwipeAreaStartCommands,
	brnDrawerSwipeAreaSwipeFrom,
} from './brn-drawer-swipe-area-presses';
import { brnDrawerSwipeAreaYieldsAtEdge } from './brn-drawer-swipe-area-scroll';

export const BRN_DRAWER_SWIPE_OPEN_VELOCITY = 0.1;
export const BRN_DRAWER_SWIPE_OPEN_START = 1;

type Awaiting = Extract<
	BrnDrawerSwipeAreaState,
	{ readonly kind: 'awaiting-axis' | 'awaiting-scroll-edge' | 'awaiting-clear-point' }
>;
type EventOf<T extends BrnDrawerSwipeAreaEvent['type']> = Extract<BrnDrawerSwipeAreaEvent, { readonly type: T }>;
type Moved = EventOf<'area-moved'>;

interface Dragged {
	readonly state: Swiping;
	readonly commands: readonly BrnDrawerSwipeAreaCommand[];
}

const IDLE: BrnDrawerSwipeAreaState = { kind: 'idle' };

function unchanged(state: BrnDrawerSwipeAreaState): BrnDrawerSwipeAreaStep {
	return { state, commands: [] };
}

function follows(state: BrnDrawerSwipeAreaHeld, event: BrnDrawerSwipeAreaTouch): boolean {
	return state.area === event.area && brnDrawerTracksSource(state.source, event.source);
}

function followsPointer(state: BrnDrawerSwipeAreaHeld, event: BrnDrawerSwipeAreaTouch): boolean {
	return state.area === event.area && brnDrawerSameSource(state.source, event.source);
}

function pressOf(state: BrnDrawerSwipeAreaPress): BrnDrawerSwipeAreaPress {
	const { area, trigger, source, input, direction, origin, startTime, offset } = state;
	return { area, trigger, source, input, direction, origin, startTime, offset };
}

function offsetOf(origin: BrnPxPoint, pointer: BrnDrawerPointerSample): BrnPxPoint {
	return { x: brnPx(pointer.clientX - origin.x), y: brnPx(pointer.clientY - origin.y) };
}

function dragged(state: Swiping, pointer: BrnDrawerPointerSample, context: BrnDrawerSwipeAreaContext): Dragged {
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
		brnSwipeDisplacement(direction, offset.x, offset.y) >= BRN_DRAWER_SWIPE_OPEN_START;
	return opening
		? {
				state: { ...next, phase: 'opened' },
				commands: [{ type: 'open-drawer', trigger: state.trigger, input: state.input }],
			}
		: { state: next, commands: [] };
}

function startOf(state: Awaiting, pointer: BrnDrawerPointerSample): BrnDrawerSwipeAreaPress {
	const press = pressOf(state);
	return press.source.kind === 'touch'
		? press
		: { ...press, origin: brnDrawerPointOf(pointer), startTime: pointer.time };
}

function begun(state: Awaiting, event: Moved, context: BrnDrawerSwipeAreaContext): BrnDrawerSwipeAreaStep {
	if (event.overControl) return unchanged({ ...pressOf(state), kind: 'awaiting-clear-point' });
	const started = brnDrawerSwipeAreaSwipeFrom(startOf(state, event.pointer));
	const step = dragged(started, event.pointer, context);
	return { state: step.state, commands: [...brnDrawerSwipeAreaStartCommands(started), ...step.commands] };
}

function atScrollEdge(state: Awaiting, event: Moved, context: BrnDrawerSwipeAreaContext): BrnDrawerSwipeAreaStep {
	const offset = offsetOf(state.origin, event.pointer);
	const along = brnSwipeDisplacement(state.direction, offset.x - state.offset.x, offset.y - state.offset.y);
	return along > 0 && brnDrawerSwipeAreaYieldsAtEdge(event.scrollEdge)
		? begun(state, event, context)
		: unchanged({ ...pressOf(state), kind: 'awaiting-scroll-edge', offset });
}

export function brnDrawerSwipeAreaMoved(
	state: BrnDrawerSwipeAreaHeld,
	event: Moved,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	if (!follows(state, event)) return unchanged(state);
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
			return lost ? letGo(state) : begun(state, event, context);
		}
		case 'awaiting-axis': {
			const offset = offsetOf(state.origin, event.pointer);
			switch (brnDrawerAttribute(state.direction, offset.x, offset.y)) {
				case 'unattributed': {
					return unchanged({ ...state, offset });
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

export function brnDrawerSwipeAreaMovedWithTwoFingers(
	state: BrnDrawerSwipeAreaHeld,
	event: EventOf<'area-moved-with-two-fingers'>,
): BrnDrawerSwipeAreaStep {
	if (!follows(state, event)) return unchanged(state);
	switch (state.kind) {
		case 'awaiting-axis':
		case 'awaiting-scroll-edge': {
			return unchanged({ ...state, offset: offsetOf(state.origin, event.pointer) });
		}
		case 'awaiting-clear-point':
		case 'left-to-browser':
		case 'swiping': {
			return unchanged(state);
		}
	}
}

export function brnDrawerSwipeAreaOpened(state: BrnDrawerSwipeAreaHeld): BrnDrawerSwipeAreaStep {
	return unchanged(state.kind === 'swiping' ? state : IDLE);
}

function finished(state: BrnDrawerSwipeAreaHeld): BrnDrawerSwipeAreaStep {
	return {
		state: IDLE,
		commands: state.kind === 'swiping' ? [{ type: 'guard-swipe-finished', area: state.area }] : [],
	};
}

function letGo(state: BrnDrawerSwipeAreaHeld): BrnDrawerSwipeAreaStep {
	const end = finished(state);
	if (state.kind !== 'swiping' || state.source.kind !== 'pointer') return end;
	const { pointerId } = state.source;
	return { ...end, commands: [...end.commands, { type: 'release-pointer', trigger: state.trigger, pointerId }] };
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
	const end = letGo(state);
	if (state.kind !== 'swiping') return end;
	const { direction, startTime, track } = state;
	const offset = brnDrawerDragOffset(direction, false, state.offset);
	const { releaseVelocity } = brnDrawerReleaseMotion(startTime, track, { offset, time });
	const displacement = brnSwipeDisplacement(direction, offset.x, offset.y);
	const velocity = brnSwipeDisplacement(direction, releaseVelocity.x, releaseVelocity.y);
	const opens =
		state.phase !== 'unlocked' &&
		(displacement >= brnDrawerSwipeOpenThreshold(brnDrawerSwipeAreaPopupSize(direction, context)) ||
			velocity >= BRN_DRAWER_SWIPE_OPEN_VELOCITY);
	return { state: end.state, commands: [...releaseChange(opens, state, context), ...end.commands] };
}

export function brnDrawerSwipeAreaEnded(
	state: BrnDrawerSwipeAreaHeld,
	event: EventOf<'area-released' | 'area-cancelled'>,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	return follows(state, event) ? released(state, event.time, context) : unchanged(state);
}

export function brnDrawerSwipeAreaMovedUnpressed(
	state: BrnDrawerSwipeAreaHeld,
	event: EventOf<'area-moved-unpressed'>,
	context: BrnDrawerSwipeAreaContext,
): BrnDrawerSwipeAreaStep {
	if (!followsPointer(state, event)) return unchanged(state);
	if (state.kind === 'awaiting-clear-point') return finished(state);
	if (state.kind !== 'swiping') return unchanged(state);
	const move = dragged(state, event.pointer, context);
	const opening = state.phase !== 'opened' && move.state.phase === 'opened';
	const release = released(move.state, event.pointer.time, { ...context, open: context.open || opening });
	return { state: release.state, commands: [...move.commands, ...release.commands] };
}

export function brnDrawerSwipeAreaInterrupted(
	state: BrnDrawerSwipeAreaHeld,
	event: EventOf<'area-moved-other-button'>,
): BrnDrawerSwipeAreaStep {
	return followsPointer(state, event) ? letGo(state) : unchanged(state);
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
