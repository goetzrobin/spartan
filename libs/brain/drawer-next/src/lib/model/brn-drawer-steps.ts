import {
	brnDrawerActiveResolved,
	brnDrawerResolvedSnapPoints,
	brnDrawerSelectedSnapPoint,
	brnDrawerSwipeSize,
} from './brn-drawer-derived';
import { awaiting, dismissed, dismissing } from './brn-drawer-dismiss-steps';
import {
	brnDrawerAttribute,
	brnDrawerRecordSample,
	brnDrawerReleaseMotion,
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
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import { brnDrawerRelease } from './brn-drawer-release';
import {
	brnDrawerSameSource,
	choose,
	freed,
	nestedAbsent,
	nestedPresent,
	popupUnmounted,
	press,
	relisted,
	remeasured,
	requested,
	reselected,
	resetOnClose,
	rest,
	sampleOf,
	shared,
	snapChange,
	touchListened,
	touchUnlistened,
	unchanged,
	type Pressed,
	type Swiping,
	type Tracking,
} from './brn-drawer-step-helpers';

function tracked(state: Tracking, sample: BrnDrawerSample, kind: Tracking['kind']): BrnDrawerLive {
	return { ...state, kind, offset: sample.offset, track: brnDrawerRecordSample(state.track, sample) };
}

function attribute(
	state: Pressed,
	source: BrnDrawerSwipeSource,
	pointer: BrnDrawerPointerSample,
	context: BrnDrawerContext,
): BrnDrawerStep {
	if (!brnDrawerSameSource(source, state.source)) {
		return unchanged(state);
	}
	const sample = sampleOf(state.origin, pointer);
	const attribution = brnDrawerAttribute(context.swipeDirection, sample.offset.x, sample.offset.y);
	switch (attribution) {
		case 'cross-axis': {
			return context.snapPoints.length > 0
				? { state: tracked(state, sample, 'pressed'), commands: [] }
				: { state: rest(state), commands: freed(state) };
		}
		case 'drawer-axis': {
			return { state: tracked(state, sample, 'swiping'), commands: [] };
		}
		case 'unattributed': {
			return { state: tracked(state, sample, 'pressed'), commands: [] };
		}
	}
}

function drag(state: Swiping, source: BrnDrawerSwipeSource, pointer: BrnDrawerPointerSample): BrnDrawerStep {
	if (!brnDrawerSameSource(source, state.source)) {
		return unchanged(state);
	}
	return { state: tracked(state, sampleOf(state.origin, pointer), 'swiping'), commands: [] };
}

function cancel(state: Tracking, source: BrnDrawerSwipeSource): BrnDrawerStep {
	return brnDrawerSameSource(source, state.source) ? { state: rest(state), commands: freed(state) } : unchanged(state);
}

function release(
	state: Tracking,
	source: BrnDrawerSwipeSource,
	pointer: BrnDrawerPointerSample,
	context: BrnDrawerContext,
): BrnDrawerStep {
	if (!brnDrawerSameSource(source, state.source)) {
		return unchanged(state);
	}
	if (state.popup === 'unmounted') {
		return { state: rest(state), commands: freed(state) };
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
			return { state: rest(state), commands: freed(state) };
		}
		case 'settle': {
			return {
				state: rest(state, choose(state.snap, decision.snapPoint)),
				commands: [...freed(state), snapChange({ kind: 'swipe-settled', value: decision.snapPoint })],
			};
		}
		case 'dismiss': {
			const restore = brnDrawerSelectedSnapPoint(state.snap, context);
			const cleared: readonly BrnDrawerCommand[] =
				snapPoints === null ? [] : [snapChange({ kind: 'swipe-dismissed', value: null })];
			return {
				state: {
					...shared(state),
					kind: 'dismissing',
					snap: snapPoints === null ? state.snap : choose(state.snap, null),
					restore,
					offset: state.offset,
					scalar: decision.scalar,
				},
				commands: [...freed(state), ...cleared, { type: 'request-swipe-close' }],
			};
		}
	}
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
		case 'awaiting-close': {
			return awaiting(state, event, context);
		}
		case 'dismissed': {
			return dismissed(state, event);
		}
	}
}

function resting(state: BrnDrawerLive, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'measured': {
			return remeasured(state, event);
		}
		case 'popup-unmounted': {
			return popupUnmounted(state);
		}
		case 'nested-drawer-present': {
			return nestedPresent(state);
		}
		case 'nested-drawer-absent': {
			return nestedAbsent(state);
		}
		case 'snap-point-input': {
			return reselected(state, event);
		}
		case 'snap-points-input': {
			return relisted(state);
		}
		case 'snap-point-requested': {
			return requested(state, event.value);
		}
		case 'swipe-pressed': {
			return press(state, event.source, event.pointer, context);
		}
		case 'swipe-attributed': {
			return press(state, event.source, event.pointer, context, 'swiping');
		}
		case 'closed': {
			return touchUnlistened(resetOnClose(state, context, [], event.reason));
		}
		case 'destroyed': {
			return touchUnlistened({ state: { kind: 'destroyed' }, commands: [] });
		}
		case 'opened': {
			return touchListened(unchanged(state));
		}
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-unclaimed':
		case 'swipe-moved-other-button':
		case 'swipe-close-answered':
		case 'open-input-frame-ended':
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
		case 'popup-unmounted': {
			return popupUnmounted(state);
		}
		case 'nested-drawer-present': {
			return nestedPresent(state);
		}
		case 'nested-drawer-absent': {
			return nestedAbsent(state);
		}
		case 'snap-point-input': {
			return reselected(state, event);
		}
		case 'snap-points-input': {
			return relisted(state);
		}
		case 'snap-point-requested': {
			return requested(state, event.value);
		}
		case 'swipe-moved': {
			return state.kind === 'pressed'
				? attribute(state, event.source, event.pointer, context)
				: drag(state, event.source, event.pointer);
		}
		case 'swipe-released': {
			return release(state, event.source, event.pointer, context);
		}
		case 'swipe-cancelled':
		case 'swipe-unclaimed':
		case 'swipe-moved-other-button': {
			return cancel(state, event.source);
		}
		case 'closed': {
			return touchUnlistened(resetOnClose(state, context, freed(state), event.reason));
		}
		case 'destroyed': {
			return touchUnlistened({ state: { kind: 'destroyed' }, commands: freed(state) });
		}
		case 'opened': {
			return touchListened(unchanged(state));
		}
		case 'swipe-pressed':
		case 'swipe-attributed':
		case 'swipe-close-answered':
		case 'open-input-frame-ended':
		case 'hidden': {
			return unchanged(state);
		}
	}
}
