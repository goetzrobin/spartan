import type { BrnMs } from '@spartan-ng/brain/core/pure';
import {
	type BrnDrawerDragging,
	brnDrawerActiveResolved,
	brnDrawerResolvedSnapPoints,
	brnDrawerSelectedSnapPoint,
	brnDrawerSwipeSize,
} from './brn-drawer-derived';
import { awaiting, dismissed, dismissing } from './brn-drawer-dismiss-steps';
import {
	BRN_DRAWER_NO_OFFSET,
	brnDrawerDragOffset,
	brnDrawerRecordSample,
	brnDrawerReleaseMotion,
	brnDrawerStartTrack,
} from './brn-drawer-gesture';
import type {
	BrnDrawerCommand,
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerLive,
	BrnDrawerPointerSample,
	BrnDrawerPress,
	BrnDrawerState,
	BrnDrawerStep,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import { brnDrawerOwnedAfter } from './brn-drawer-owned-drag';
import { brnDrawerRelease } from './brn-drawer-release';
import { brnDrawerTurn } from './brn-drawer-reversal';
import {
	type Tracking,
	brnDrawerParentReport,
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
} from './brn-drawer-step-helpers';

function based(state: Tracking, pointer: BrnDrawerPointerSample): BrnDrawerPress {
	if (state.kind !== 'pressed' || state.baseline === 'press') return state;
	const origin = { x: pointer.clientX, y: pointer.clientY };
	return { ...state, origin, startTime: pointer.time, track: brnDrawerStartTrack(sampleOf(origin, pointer)) };
}

function move(
	state: Tracking,
	source: BrnDrawerSwipeSource,
	pointer: BrnDrawerPointerSample,
	context: BrnDrawerContext,
): Tracking {
	if (!brnDrawerSameSource(source, state.source)) {
		return state;
	}
	const { origin, startTime, track } = based(state, pointer);
	const moved = sampleOf(origin, pointer);
	const offset = brnDrawerDragOffset(context.swipeDirection, context.snapPoints.length > 0, moved.offset);
	const turn = brnDrawerTurn(state.turn, { x: pointer.clientX, y: pointer.clientY });
	const owned = brnDrawerOwnedAfter(state, moved.offset, turn, context);
	const dragging: BrnDrawerDragging = {
		...shared(state),
		...(owned === null ? ({ kind: 'drifting' } as const) : ({ kind: 'swiping', ...owned } as const)),
		source: state.source,
		origin,
		startTime,
		offset,
		track: brnDrawerRecordSample(track, { offset, time: pointer.time }),
		turn,
		threshold: owned?.threshold ?? state.threshold,
		parentReport: state.kind === 'pressed' ? 'quiet' : state.parentReport,
	};
	return { ...dragging, parentReport: brnDrawerParentReport(dragging, context) };
}

function cancel(state: Tracking, source: BrnDrawerSwipeSource): BrnDrawerStep {
	return brnDrawerSameSource(source, state.source) ? { state: rest(state), commands: freed(state) } : unchanged(state);
}

function release(state: Tracking, source: BrnDrawerSwipeSource, time: BrnMs, context: BrnDrawerContext): BrnDrawerStep {
	if (!brnDrawerSameSource(source, state.source)) {
		return unchanged(state);
	}
	if (state.popup === 'unmounted') {
		return { state: rest(state), commands: freed(state) };
	}
	const offset = state.kind === 'pressed' ? BRN_DRAWER_NO_OFFSET : state.offset;
	const snapPoints = brnDrawerResolvedSnapPoints(state.layout, context);
	const decision = brnDrawerRelease({
		swipeDirection: context.swipeDirection,
		attributed: state.kind === 'swiping',
		reversed: state.kind === 'swiping' && state.reversal === 'reversed',
		motion: brnDrawerReleaseMotion(state.startTime, state.track, { offset, time }),
		size: brnDrawerSwipeSize(state.layout, context),
		threshold: state.threshold,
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
			const kept = decision.snapPoint === 'kept';
			const cleared: readonly BrnDrawerCommand[] = kept ? [] : [snapChange({ kind: 'swipe-dismissed', value: null })];
			return {
				state: {
					...shared(state),
					kind: 'dismissing',
					snap: kept ? state.snap : choose(state.snap, null),
					snapEffect: kept
						? { kind: 'kept' }
						: { kind: 'cleared', restore: brnDrawerSelectedSnapPoint(state.snap, context) },
					offset,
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
		case 'drifting':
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
			return press(state, event, context);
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
		case 'swipe-moved-unpressed':
		case 'swipe-released':
		case 'swipe-pointer-cancelled':
		case 'swipe-cancelled':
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
			return unchanged(move(state, event.source, event.pointer, context));
		}
		case 'swipe-moved-unpressed': {
			return release(move(state, event.source, event.pointer, context), event.source, event.pointer.time, context);
		}
		case 'swipe-released':
		case 'swipe-pointer-cancelled': {
			return release(state, event.source, event.time, context);
		}
		case 'swipe-cancelled':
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
		case 'swipe-close-answered':
		case 'open-input-frame-ended':
		case 'hidden': {
			return unchanged(state);
		}
	}
}
