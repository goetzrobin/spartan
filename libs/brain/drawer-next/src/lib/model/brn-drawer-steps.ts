import {
	brnDrawerActiveResolved,
	brnDrawerResolvedSnapPoints,
	brnDrawerSelectedSnapPoint,
	brnDrawerSwipeSize,
} from './brn-drawer-derived';
import {
	brnDrawerAttribute,
	brnDrawerRecordSample,
	brnDrawerReleaseMotion,
	brnDrawerStartTrack,
	type BrnDrawerSample,
} from './brn-drawer-gesture';
import type {
	BrnDrawerCommand,
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerLive,
	BrnDrawerPointerSample,
	BrnDrawerState,
	BrnDrawerStep,
} from './brn-drawer-model';
import { brnDrawerRelease } from './brn-drawer-release';
import {
	choose,
	dismissedFrom,
	freed,
	relisted,
	remeasured,
	requested,
	reselected,
	resetOnClose,
	rest,
	sampleOf,
	shared,
	snapChange,
	unchanged,
	type Dismissed,
	type Dismissing,
	type Pressed,
	type Swiping,
	type Tracking,
} from './brn-drawer-step-helpers';

function press(live: BrnDrawerLive, pointer: BrnDrawerPointerSample, context: BrnDrawerContext): BrnDrawerStep {
	if (!context.swipeEnabled) {
		return unchanged(live);
	}
	const origin = { x: pointer.clientX, y: pointer.clientY };
	const start = sampleOf(origin, pointer);
	return {
		state: {
			...shared(live),
			kind: 'pressed',
			pointerId: pointer.pointerId,
			origin,
			startTime: pointer.time,
			offset: start.offset,
			track: brnDrawerStartTrack(start),
		},
		commands: [{ type: 'capture-pointer', pointerId: pointer.pointerId }],
	};
}

function tracked(state: Tracking, sample: BrnDrawerSample, kind: Tracking['kind']): BrnDrawerLive {
	return { ...state, kind, offset: sample.offset, track: brnDrawerRecordSample(state.track, sample) };
}

function attribute(state: Pressed, pointer: BrnDrawerPointerSample, context: BrnDrawerContext): BrnDrawerStep {
	if (pointer.pointerId !== state.pointerId) {
		return unchanged(state);
	}
	const sample = sampleOf(state.origin, pointer);
	const attribution = brnDrawerAttribute(context.swipeDirection, sample.offset.x, sample.offset.y);
	switch (attribution) {
		case 'cross-axis': {
			return { state: rest(state), commands: [freed(state)] };
		}
		case 'drawer-axis': {
			return { state: tracked(state, sample, 'swiping'), commands: [] };
		}
		case 'unattributed': {
			return { state: tracked(state, sample, 'pressed'), commands: [] };
		}
	}
}

function drag(state: Swiping, pointer: BrnDrawerPointerSample): BrnDrawerStep {
	if (pointer.pointerId !== state.pointerId) {
		return unchanged(state);
	}
	return { state: tracked(state, sampleOf(state.origin, pointer), 'swiping'), commands: [] };
}

function cancel(state: Tracking, pointerId: number): BrnDrawerStep {
	return pointerId === state.pointerId ? { state: rest(state), commands: [freed(state)] } : unchanged(state);
}

function release(state: Tracking, pointer: BrnDrawerPointerSample, context: BrnDrawerContext): BrnDrawerStep {
	if (pointer.pointerId !== state.pointerId) {
		return unchanged(state);
	}
	const snapPoints = brnDrawerResolvedSnapPoints(state.layout, context);
	const decision = brnDrawerRelease({
		swipeDirection: context.swipeDirection,
		attributed: state.kind === 'swiping',
		motion: brnDrawerReleaseMotion(state.startTime, state.track, sampleOf(state.origin, pointer)),
		size: brnDrawerSwipeSize(state.layout, context),
		snapPoints,
		active: brnDrawerActiveResolved(state, context),
		sequential: context.snapToSequentialPoints,
	});
	switch (decision.kind) {
		case 'restore': {
			return { state: rest(state), commands: [freed(state)] };
		}
		case 'settle': {
			return {
				state: rest(state, choose(state.snap, decision.snapPoint, context)),
				commands: [freed(state), snapChange(decision.snapPoint, 'swipe')],
			};
		}
		case 'dismiss': {
			const restore = brnDrawerSelectedSnapPoint(state.snap);
			const cleared: readonly BrnDrawerCommand[] = snapPoints === null ? [] : [snapChange(null, 'swipe')];
			return {
				state: {
					...shared(state),
					kind: 'dismissing',
					snap: snapPoints === null ? state.snap : choose(state.snap, null, context),
					restore,
					offset: state.offset,
					scalar: decision.scalar,
				},
				commands: [freed(state), ...cleared, { type: 'request-swipe-close' }],
			};
		}
	}
}

function answer(state: Dismissing, accepted: boolean, context: BrnDrawerContext): BrnDrawerStep {
	if (accepted) {
		return dismissedFrom(state, context);
	}
	if (context.snapPoints.length === 0) {
		return { state: rest(state), commands: [] };
	}
	return {
		state: rest(state, choose(state.snap, state.restore, context)),
		commands: [snapChange(state.restore, 'swipe')],
	};
}

export function nextBrnDrawerState(
	state: BrnDrawerState,
	event: BrnDrawerEvent,
	context: BrnDrawerContext,
): BrnDrawerStep {
	switch (state.kind) {
		case 'destroyed': {
			return unchanged(state);
		}
		case 'resting': {
			return resting(state, event, context);
		}
		case 'pressed':
		case 'swiping': {
			return tracking(state, event, context);
		}
		case 'dismissing': {
			return dismissing(state, event, context);
		}
		case 'dismissed': {
			return dismissed(state, event, context);
		}
	}
}

function resting(state: BrnDrawerLive, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'measured': {
			return remeasured(state, event);
		}
		case 'snap-point-input': {
			return reselected(state, event, context);
		}
		case 'snap-points-input': {
			return relisted(state, context);
		}
		case 'snap-point-requested': {
			return requested(state, event.value, context);
		}
		case 'swipe-pressed': {
			return press(state, event.pointer, context);
		}
		case 'closed': {
			return resetOnClose(state, context, [], 'close');
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-close-answered':
		case 'opened':
		case 'hidden': {
			return unchanged(state);
		}
	}
}

function tracking(state: Tracking, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'measured': {
			return remeasured(state, event);
		}
		case 'snap-point-input': {
			return reselected(state, event, context);
		}
		case 'snap-points-input': {
			return relisted(state, context);
		}
		case 'snap-point-requested': {
			return requested(state, event.value, context);
		}
		case 'swipe-moved': {
			return state.kind === 'pressed' ? attribute(state, event.pointer, context) : drag(state, event.pointer);
		}
		case 'swipe-released': {
			return release(state, event.pointer, context);
		}
		case 'swipe-cancelled': {
			return cancel(state, event.pointerId);
		}
		case 'closed': {
			return resetOnClose(state, context, [freed(state)], 'close');
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [freed(state)] };
		}
		case 'swipe-pressed':
		case 'swipe-close-answered':
		case 'opened':
		case 'hidden': {
			return unchanged(state);
		}
	}
}

function dismissing(state: Dismissing, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'measured': {
			return remeasured(state, event);
		}
		case 'snap-point-input': {
			return reselected(state, event, context);
		}
		case 'snap-points-input': {
			return relisted(state, context);
		}
		case 'swipe-close-answered': {
			return answer(state, event.accepted, context);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
		case 'closed': {
			return dismissedFrom(state, context);
		}
		case 'snap-point-requested':
		case 'swipe-pressed':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'opened':
		case 'hidden': {
			return unchanged(state);
		}
	}
}

function dismissed(state: Dismissed, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'measured': {
			return remeasured(state, event);
		}
		case 'snap-point-input': {
			return reselected(state, event, context);
		}
		case 'snap-points-input': {
			return relisted(state, context);
		}
		case 'snap-point-requested': {
			return requested(state, event.value, context);
		}
		case 'opened':
		case 'hidden': {
			return { state: rest(state), commands: [] };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
		case 'swipe-pressed':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-close-answered':
		case 'closed': {
			return unchanged(state);
		}
	}
}
