import type { BrnDrawerSample } from './brn-drawer-gesture';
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
import { brnDrawerSnapFallback } from './brn-drawer-model';
import { brnDrawerPixels } from './brn-drawer-pixels';
import type { BrnDrawerSnapPoint } from './brn-drawer-snap-points';

export type Pressed = Extract<BrnDrawerLive, { readonly kind: 'pressed' }>;
export type Swiping = Extract<BrnDrawerLive, { readonly kind: 'swiping' }>;
export type Dismissing = Extract<BrnDrawerLive, { readonly kind: 'dismissing' }>;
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

export function choose(
	snap: BrnDrawerSnapSelection,
	value: BrnDrawerSnapPoint | null,
	context: BrnDrawerContext,
): BrnDrawerSnapSelection {
	return snap.kind === 'controlled' ? snap : brnDrawerSnapFallback({ kind: 'uncontrolled', value }, context);
}

function selectionFrom(
	snap: BrnDrawerSnapSelection,
	input: BrnDrawerSnapInput,
	context: BrnDrawerContext,
): BrnDrawerSnapSelection {
	return input.kind === 'set'
		? { kind: 'controlled', value: input.value }
		: brnDrawerSnapFallback({ kind: 'uncontrolled', value: snap.value }, context);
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
	context: BrnDrawerContext,
): BrnDrawerStep {
	return { state: { ...live, snap: selectionFrom(live.snap, event.input, context) }, commands: [] };
}

export function requested(
	live: BrnDrawerLive,
	value: BrnDrawerSnapPoint | null,
	context: BrnDrawerContext,
): BrnDrawerStep {
	return { state: { ...live, snap: choose(live.snap, value, context) }, commands: [snapChange(value, 'none')] };
}

export function relisted(live: BrnDrawerLive, context: BrnDrawerContext): BrnDrawerStep {
	return { state: { ...live, snap: brnDrawerSnapFallback(live.snap, context) }, commands: [] };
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
		state: rest(live, choose(live.snap, context.defaultSnapPoint, context)),
		commands: [...release, snapChange(context.defaultSnapPoint, reason)],
	};
}

export function dismissedFrom(state: Dismissing, context: BrnDrawerContext): BrnDrawerStep {
	const listed = context.snapPoints.length > 0;
	return {
		state: {
			kind: 'dismissed',
			layout: state.layout,
			snap: listed ? choose(state.snap, context.defaultSnapPoint, context) : state.snap,
			offset: state.offset,
			scalar: state.scalar,
		},
		commands: listed ? [snapChange(context.defaultSnapPoint, 'swipe')] : [],
	};
}
