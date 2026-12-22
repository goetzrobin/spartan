import { type BrnPxPoint, brnPx, brnSwipeDisplacement } from '@spartan-ng/brain/core/pure';
import {
	type BrnDrawerDragging,
	brnDrawerSwipeProgress,
	brnDrawerSwipeSize,
	brnDrawerTakesBothWays,
} from './brn-drawer-derived';
import { type BrnDrawerSample, brnDrawerStartTrack } from './brn-drawer-gesture';
import type {
	BrnDrawerChangeReason,
	BrnDrawerCommand,
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerHeightMode,
	BrnDrawerLive,
	BrnDrawerParentReport,
	BrnDrawerPointerSample,
	BrnDrawerShared,
	BrnDrawerSnapChange,
	BrnDrawerSnapInput,
	BrnDrawerSnapSelection,
	BrnDrawerState,
	BrnDrawerStep,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import {
	BRN_DRAWER_DEFAULT_SWIPE_THRESHOLD,
	BRN_DRAWER_MIN_SWIPE_THRESHOLD,
	brnDrawerSwipeThreshold,
} from './brn-drawer-release';
import type { BrnDrawerSnapPoint } from './brn-drawer-snap-points';

export type Pressed = Extract<BrnDrawerLive, { readonly kind: 'pressed' }>;
export type Swiping = Extract<BrnDrawerLive, { readonly kind: 'swiping' }>;
export type Dismissing = Extract<BrnDrawerLive, { readonly kind: 'dismissing' }>;
export type Awaiting = Extract<BrnDrawerLive, { readonly kind: 'awaiting-close' }>;
export type Dismissed = Extract<BrnDrawerLive, { readonly kind: 'dismissed' }>;
export type Drifting = Extract<BrnDrawerLive, { readonly kind: 'drifting' }>;
export type Tracking = Pressed | Drifting | Swiping;

export function unchanged(state: BrnDrawerState): BrnDrawerStep {
	return { state, commands: [] };
}

export function touchListened(step: BrnDrawerStep): BrnDrawerStep {
	return { state: step.state, commands: [...step.commands, { type: 'listen-touch-moves' }] };
}

export function touchUnlistened(step: BrnDrawerStep): BrnDrawerStep {
	return { state: step.state, commands: [...step.commands, { type: 'unlisten-touch-moves' }] };
}

export function shared(live: BrnDrawerLive): BrnDrawerShared {
	return { popup: live.popup, layout: live.layout, height: live.height, snap: live.snap };
}

export function rest(live: BrnDrawerLive, snap: BrnDrawerSnapSelection = live.snap): BrnDrawerLive {
	return { kind: 'resting', popup: live.popup, layout: live.layout, height: live.height, snap };
}

export function choose(snap: BrnDrawerSnapSelection, value: BrnDrawerSnapPoint | null): BrnDrawerSnapSelection {
	return snap.kind === 'controlled' ? snap : { kind: 'uncontrolled', value };
}

function selectionFrom(snap: BrnDrawerSnapSelection, input: BrnDrawerSnapInput): BrnDrawerSnapSelection {
	return input.kind === 'set'
		? { kind: 'controlled', value: input.value }
		: { kind: 'uncontrolled', value: snap.value };
}

export function snapChange(change: BrnDrawerSnapChange): BrnDrawerCommand {
	return { type: 'emit-snap-point-change', change };
}

export function brnDrawerPointOf(pointer: BrnDrawerPointerSample): BrnPxPoint {
	return { x: pointer.clientX, y: pointer.clientY };
}

export function brnDrawerSameSource(a: BrnDrawerSwipeSource, b: BrnDrawerSwipeSource): boolean {
	switch (a.kind) {
		case 'pointer': {
			return b.kind === 'pointer' && a.pointerId === b.pointerId;
		}
		case 'touch': {
			return b.kind === 'touch' && a.touchId === b.touchId;
		}
	}
}

export function brnDrawerTracksSource(tracked: BrnDrawerSwipeSource, source: BrnDrawerSwipeSource): boolean {
	return tracked.kind === 'touch' ? source.kind === 'touch' : brnDrawerSameSource(tracked, source);
}

export function brnDrawerParentReport(state: BrnDrawerDragging, context: BrnDrawerContext): BrnDrawerParentReport {
	if (brnDrawerSwipeProgress(state, context) <= 0) return 'quiet';
	const along = brnSwipeDisplacement(context.swipeDirection, state.offset.x, state.offset.y);
	return Math.abs(along) >= BRN_DRAWER_MIN_SWIPE_THRESHOLD ? 'reported' : state.parentReport;
}

export function freed(state: Tracking): readonly BrnDrawerCommand[] {
	switch (state.source.kind) {
		case 'pointer': {
			return [{ type: 'release-pointer', pointerId: state.source.pointerId }];
		}
		case 'touch': {
			return [];
		}
	}
}

function captured(source: BrnDrawerSwipeSource): readonly BrnDrawerCommand[] {
	switch (source.kind) {
		case 'pointer': {
			return [{ type: 'capture-pointer', pointerId: source.pointerId }];
		}
		case 'touch': {
			return [];
		}
	}
}

export function remeasured(
	live: BrnDrawerLive,
	event: Extract<BrnDrawerEvent, { readonly type: 'measured' }>,
): BrnDrawerStep {
	switch (live.height.kind) {
		case 'measured': {
			return { state: { ...live, popup: 'mounted', layout: event.layout }, commands: [] };
		}
		case 'pin-pending': {
			const height: BrnDrawerHeightMode = event.layout.popupHeight > 0 ? { kind: 'pinned' } : { kind: 'pin-pending' };
			return { state: { ...live, popup: 'mounted', layout: event.layout, height }, commands: [] };
		}
		case 'pinned': {
			return {
				state: { ...live, popup: 'mounted', layout: { ...event.layout, popupHeight: live.layout.popupHeight } },
				commands: [],
			};
		}
	}
}

export function popupUnmounted(live: BrnDrawerLive): BrnDrawerStep {
	return { state: { ...live, popup: 'unmounted' }, commands: [] };
}

export function nestedPresent(live: BrnDrawerLive): BrnDrawerStep {
	switch (live.height.kind) {
		case 'measured': {
			const height: BrnDrawerHeightMode = live.layout.popupHeight > 0 ? { kind: 'pinned' } : { kind: 'pin-pending' };
			return { state: { ...live, height }, commands: [] };
		}
		case 'pin-pending':
		case 'pinned': {
			return unchanged(live);
		}
	}
}

export function nestedAbsent(live: BrnDrawerLive): BrnDrawerStep {
	switch (live.height.kind) {
		case 'measured': {
			return unchanged(live);
		}
		case 'pin-pending':
		case 'pinned': {
			return { state: { ...live, height: { kind: 'measured' } }, commands: [] };
		}
	}
}

export function reselected(
	live: BrnDrawerLive,
	event: Extract<BrnDrawerEvent, { readonly type: 'snap-point-input' }>,
): BrnDrawerStep {
	return { state: { ...live, snap: selectionFrom(live.snap, event.input) }, commands: [] };
}

export function requested(live: BrnDrawerLive, value: BrnDrawerSnapPoint | null): BrnDrawerStep {
	return { state: { ...live, snap: choose(live.snap, value) }, commands: [snapChange({ kind: 'requested', value })] };
}

export function relisted(live: BrnDrawerLive): BrnDrawerStep {
	return { state: live, commands: [] };
}

export function sampleOf(origin: Tracking['origin'], pointer: BrnDrawerPointerSample): BrnDrawerSample {
	return {
		offset: { x: brnPx(pointer.clientX - origin.x), y: brnPx(pointer.clientY - origin.y) },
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
		commands: [...release, snapChange({ kind: 'drawer-closed', value: context.defaultSnapPoint, reason })],
	};
}

function closedChange(value: BrnDrawerSnapPoint | null, reason: BrnDrawerChangeReason): BrnDrawerSnapChange {
	return reason === 'swipe' ? { kind: 'swipe-closed', value } : { kind: 'drawer-closed', value, reason };
}

export function dismissedFrom(
	state: Dismissing | Awaiting,
	context: BrnDrawerContext,
	reason: BrnDrawerChangeReason,
): BrnDrawerStep {
	const listed = context.snapPoints.length > 0;
	return {
		state: {
			kind: 'dismissed',
			popup: state.popup,
			layout: state.layout,
			height: state.height,
			snap: listed ? choose(state.snap, context.defaultSnapPoint) : state.snap,
			offset: state.offset,
			scalar: state.scalar,
		},
		commands: listed ? [snapChange(closedChange(context.defaultSnapPoint, reason))] : [],
	};
}

export function restored(state: Dismissing | Awaiting): BrnDrawerStep {
	switch (state.snapEffect.kind) {
		case 'kept': {
			return { state: rest(state), commands: [] };
		}
		case 'cleared': {
			return {
				state: rest(state, choose(state.snap, state.snapEffect.restore)),
				commands: [snapChange({ kind: 'swipe-refused', value: state.snapEffect.restore })],
			};
		}
	}
}

export function press(
	live: BrnDrawerLive,
	{ source, pointer, baseline }: Extract<BrnDrawerEvent, { readonly type: 'swipe-pressed' }>,
	context: BrnDrawerContext,
): BrnDrawerStep {
	if (!context.swipeEnabled) {
		return unchanged(live);
	}
	const origin = brnDrawerPointOf(pointer);
	const start = sampleOf(origin, pointer);
	return {
		state: {
			...shared(live),
			kind: 'pressed',
			baseline,
			source,
			origin,
			startTime: pointer.time,
			track: brnDrawerStartTrack(start),
			turn: { from: origin, last: origin },
			threshold: brnDrawerTakesBothWays(context)
				? BRN_DRAWER_DEFAULT_SWIPE_THRESHOLD
				: brnDrawerSwipeThreshold(brnDrawerSwipeSize(live.layout, context)),
		},
		commands: captured(source),
	};
}
