import { type BrnDrawerSample, brnDrawerStartTrack } from './brn-drawer-gesture';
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
import type { BrnDrawerSnapPoint } from './brn-drawer-snap-points';

export type Pressed = Extract<BrnDrawerLive, { readonly kind: 'pressed' }>;
export type Swiping = Extract<BrnDrawerLive, { readonly kind: 'swiping' }>;
export type Dismissing = Extract<BrnDrawerLive, { readonly kind: 'dismissing' }>;
export type Awaiting = Extract<BrnDrawerLive, { readonly kind: 'awaiting-close' }>;
export type Dismissed = Extract<BrnDrawerLive, { readonly kind: 'dismissed' }>;
export type Tracking = Pressed | Swiping;

export function unchanged(state: BrnDrawerState): BrnDrawerStep {
	return { state, commands: [] };
}

export function shared(live: BrnDrawerLive): BrnDrawerShared {
	return { layout: live.layout, snap: live.snap };
}

export function rest(live: BrnDrawerLive, snap: BrnDrawerSnapSelection = live.snap): BrnDrawerLive {
	return { kind: 'resting', layout: live.layout, snap };
}

export function choose(snap: BrnDrawerSnapSelection, value: BrnDrawerSnapPoint | null): BrnDrawerSnapSelection {
	return snap.kind === 'controlled' ? snap : { kind: 'uncontrolled', value };
}

function selectionFrom(snap: BrnDrawerSnapSelection, input: BrnDrawerSnapInput): BrnDrawerSnapSelection {
	return input.kind === 'set'
		? { kind: 'controlled', value: input.value }
		: { kind: 'uncontrolled', value: snap.value };
}

export function snapChange(value: BrnDrawerSnapPoint | null, reason: BrnDrawerChangeReason): BrnDrawerCommand {
	return { type: 'emit-snap-point-change', value, reason };
}

export function freed(state: Tracking): BrnDrawerCommand {
	return { type: 'release-pointer', pointerId: state.pointerId };
}

export function remeasured(
	live: BrnDrawerLive,
	event: Extract<BrnDrawerEvent, { readonly type: 'measured' }>,
): BrnDrawerStep {
	return { state: { ...live, layout: event.layout }, commands: [] };
}

export function reselected(
	live: BrnDrawerLive,
	event: Extract<BrnDrawerEvent, { readonly type: 'snap-point-input' }>,
): BrnDrawerStep {
	return { state: { ...live, snap: selectionFrom(live.snap, event.input) }, commands: [] };
}

export function requested(live: BrnDrawerLive, value: BrnDrawerSnapPoint | null): BrnDrawerStep {
	return { state: { ...live, snap: choose(live.snap, value) }, commands: [snapChange(value, 'none')] };
}

export function relisted(live: BrnDrawerLive): BrnDrawerStep {
	return { state: live, commands: [] };
}

export function sampleOf(origin: Tracking['origin'], pointer: BrnDrawerPointerSample): BrnDrawerSample {
	return {
		offset: { x: brnDrawerPixels(pointer.clientX - origin.x), y: brnDrawerPixels(pointer.clientY - origin.y) },
		time: pointer.time,
	};
}

export function resetOnClose(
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

export function dismissedFrom(state: Dismissing | Awaiting, context: BrnDrawerContext): BrnDrawerStep {
	const listed = context.snapPoints.length > 0;
	return {
		state: {
			kind: 'dismissed',
			layout: state.layout,
			snap: listed ? choose(state.snap, context.defaultSnapPoint) : state.snap,
			offset: state.offset,
			scalar: state.scalar,
		},
		commands: listed ? [snapChange(context.defaultSnapPoint, 'swipe')] : [],
	};
}

export function restored(state: Dismissing | Awaiting, context: BrnDrawerContext): BrnDrawerStep {
	if (context.snapPoints.length === 0) {
		return { state: rest(state), commands: [] };
	}
	return {
		state: rest(state, choose(state.snap, state.restore)),
		commands: [snapChange(state.restore, 'swipe')],
	};
}

export function press(live: BrnDrawerLive, pointer: BrnDrawerPointerSample, context: BrnDrawerContext): BrnDrawerStep {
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
