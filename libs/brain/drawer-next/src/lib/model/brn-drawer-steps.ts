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
	BrnDrawerChangeReason,
	BrnDrawerCommand,
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerLive,
	BrnDrawerPointerSample,
	BrnDrawerShared,
	BrnDrawerSnapInput,
	BrnDrawerSnapSelection,
	BrnDrawerState,
	BrnDrawerStep,
} from './brn-drawer-model';
import { brnDrawerPixels } from './brn-drawer-pixels';
import { brnDrawerRelease } from './brn-drawer-release';
import type { BrnDrawerSnapPoint } from './brn-drawer-snap-points';

type Swiping = Extract<BrnDrawerLive, { readonly kind: 'swiping' }>;

function unchanged(state: BrnDrawerState): BrnDrawerStep {
	return { state, commands: [] };
}

function shared(live: BrnDrawerLive): BrnDrawerShared {
	return { layout: live.layout, snap: live.snap };
}

function rest(live: BrnDrawerLive, snap: BrnDrawerSnapSelection = live.snap): BrnDrawerLive {
	return { kind: 'resting', layout: live.layout, snap };
}

function choose(snap: BrnDrawerSnapSelection, value: BrnDrawerSnapPoint | null): BrnDrawerSnapSelection {
	return snap.kind === 'controlled' ? snap : { kind: 'uncontrolled', value };
}

function selectionFrom(snap: BrnDrawerSnapSelection, input: BrnDrawerSnapInput): BrnDrawerSnapSelection {
	return input.kind === 'set'
		? { kind: 'controlled', value: input.value }
		: { kind: 'uncontrolled', value: snap.value };
}

function snapChange(value: BrnDrawerSnapPoint | null, reason: BrnDrawerChangeReason): BrnDrawerCommand {
	return { type: 'emit-snap-point-change', value, reason };
}

function sampleOf(origin: Swiping['origin'], pointer: BrnDrawerPointerSample): BrnDrawerSample {
	return {
		offset: { x: brnDrawerPixels(pointer.clientX - origin.x), y: brnDrawerPixels(pointer.clientY - origin.y) },
		time: pointer.time,
	};
}

function resetOnClose(
	live: BrnDrawerLive,
	context: BrnDrawerContext,
	release: readonly BrnDrawerCommand[],
	reason: BrnDrawerChangeReason,
): BrnDrawerStep {
	if (context.snapPoints.length === 0) {
		return { state: rest(live), commands: release };
	}
	return {
		state: rest(live, choose(live.snap, context.defaultSnapPoint)),
		commands: [...release, snapChange(context.defaultSnapPoint, reason)],
	};
}

function press(live: BrnDrawerLive, pointer: BrnDrawerPointerSample, context: BrnDrawerContext): BrnDrawerStep {
	if (!context.swipeEnabled) {
		return unchanged(live);
	}
	const origin = { x: pointer.clientX, y: pointer.clientY };
	const start = sampleOf(origin, pointer);
	return {
		state: {
			...shared(live),
			kind: 'swiping',
			pointerId: pointer.pointerId,
			origin,
			startTime: pointer.time,
			offset: start.offset,
			attribution: 'unattributed',
			track: brnDrawerStartTrack(start),
		},
		commands: [{ type: 'capture-pointer', pointerId: pointer.pointerId }],
	};
}

function move(state: Swiping, pointer: BrnDrawerPointerSample, context: BrnDrawerContext): BrnDrawerStep {
	if (pointer.pointerId !== state.pointerId) {
		return unchanged(state);
	}
	const sample = sampleOf(state.origin, pointer);
	const attribution =
		state.attribution === 'unattributed'
			? brnDrawerAttribute(context.swipeDirection, sample.offset.x, sample.offset.y)
			: state.attribution;
	if (attribution === 'cross-axis') {
		return { state: rest(state), commands: [{ type: 'release-pointer', pointerId: state.pointerId }] };
	}
	return {
		state: { ...state, offset: sample.offset, attribution, track: brnDrawerRecordSample(state.track, sample) },
		commands: [],
	};
}

function release(state: Swiping, pointer: BrnDrawerPointerSample, context: BrnDrawerContext): BrnDrawerStep {
	if (pointer.pointerId !== state.pointerId) {
		return unchanged(state);
	}
	const freed: BrnDrawerCommand = { type: 'release-pointer', pointerId: state.pointerId };
	const snapPoints = brnDrawerResolvedSnapPoints(state.layout, context);
	const decision = brnDrawerRelease({
		swipeDirection: context.swipeDirection,
		attributed: state.attribution === 'drawer-axis',
		motion: brnDrawerReleaseMotion(state.startTime, state.track, sampleOf(state.origin, pointer)),
		size: brnDrawerSwipeSize(state.layout, context),
		snapPoints,
		active: brnDrawerActiveResolved(state, context),
		sequential: context.snapToSequentialPoints,
	});
	switch (decision.kind) {
		case 'restore': {
			return { state: rest(state), commands: [freed] };
		}
		case 'settle': {
			return {
				state: rest(state, choose(state.snap, decision.snapPoint)),
				commands: [freed, snapChange(decision.snapPoint, 'swipe')],
			};
		}
		case 'dismiss': {
			const restore = brnDrawerSelectedSnapPoint(state.snap, context);
			const cleared: readonly BrnDrawerCommand[] = snapPoints === null ? [] : [snapChange(null, 'swipe')];
			return {
				state: {
					...shared(state),
					kind: 'dismissing',
					snap: snapPoints === null ? state.snap : choose(state.snap, null),
					restore,
					scalar: decision.scalar,
				},
				commands: [freed, ...cleared, { type: 'request-swipe-close' }],
			};
		}
	}
}

function answer(
	state: Extract<BrnDrawerLive, { readonly kind: 'dismissing' }>,
	accepted: boolean,
	context: BrnDrawerContext,
): BrnDrawerStep {
	if (accepted) {
		return resetOnClose(state, context, [], 'swipe');
	}
	if (context.snapPoints.length === 0) {
		return { state: rest(state), commands: [] };
	}
	return { state: rest(state, choose(state.snap, state.restore)), commands: [snapChange(state.restore, 'swipe')] };
}

function common(live: BrnDrawerLive, event: BrnDrawerEvent): BrnDrawerStep | null {
	switch (event.type) {
		case 'measured': {
			return { state: { ...live, layout: event.layout }, commands: [] };
		}
		case 'snap-point-input': {
			return { state: { ...live, snap: selectionFrom(live.snap, event.input) }, commands: [] };
		}
		case 'swipe-pressed':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-close-answered':
		case 'closed':
		case 'destroyed': {
			return null;
		}
	}
}

export function nextBrnDrawerState(
	state: BrnDrawerState,
	event: BrnDrawerEvent,
	context: BrnDrawerContext,
): BrnDrawerStep {
	if (state.kind === 'destroyed') {
		return unchanged(state);
	}
	const step = common(state, event);
	if (step !== null) {
		return step;
	}
	if (event.type === 'destroyed') {
		const commands: readonly BrnDrawerCommand[] =
			state.kind === 'swiping' ? [{ type: 'release-pointer', pointerId: state.pointerId }] : [];
		return { state: { kind: 'destroyed' }, commands };
	}
	switch (state.kind) {
		case 'resting': {
			return resting(state, event, context);
		}
		case 'swiping': {
			return swiping(state, event, context);
		}
		case 'dismissing': {
			return dismissing(state, event, context);
		}
	}
}

function resting(state: BrnDrawerLive, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'swipe-pressed': {
			return press(state, event.pointer, context);
		}
		case 'closed': {
			return resetOnClose(state, context, [], 'close');
		}
		case 'measured':
		case 'snap-point-input':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'swipe-close-answered':
		case 'destroyed': {
			return unchanged(state);
		}
	}
}

function swiping(state: Swiping, event: BrnDrawerEvent, context: BrnDrawerContext): BrnDrawerStep {
	switch (event.type) {
		case 'swipe-moved': {
			return move(state, event.pointer, context);
		}
		case 'swipe-released': {
			return release(state, event.pointer, context);
		}
		case 'swipe-cancelled': {
			return event.pointerId === state.pointerId
				? { state: rest(state), commands: [{ type: 'release-pointer', pointerId: state.pointerId }] }
				: unchanged(state);
		}
		case 'closed': {
			return resetOnClose(state, context, [{ type: 'release-pointer', pointerId: state.pointerId }], 'close');
		}
		case 'measured':
		case 'snap-point-input':
		case 'swipe-pressed':
		case 'swipe-close-answered':
		case 'destroyed': {
			return unchanged(state);
		}
	}
}

function dismissing(
	state: Extract<BrnDrawerLive, { readonly kind: 'dismissing' }>,
	event: BrnDrawerEvent,
	context: BrnDrawerContext,
): BrnDrawerStep {
	switch (event.type) {
		case 'swipe-close-answered': {
			return answer(state, event.accepted, context);
		}
		case 'measured':
		case 'snap-point-input':
		case 'swipe-pressed':
		case 'swipe-moved':
		case 'swipe-released':
		case 'swipe-cancelled':
		case 'closed':
		case 'destroyed': {
			return unchanged(state);
		}
	}
}
