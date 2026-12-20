import type { BrnOrientation, BrnPx } from '@spartan-ng/brain/core';
import { brnIsPrimaryButton, brnPrimaryButtonHeld, brnPx } from '@spartan-ng/brain/core/pure';
import {
	type BrnScrollAreaLiveStep,
	brnScrollAreaStartScrolling,
	brnScrollAreaStopScrolling,
	brnScrollAreaUnchanged,
} from './brn-scroll-area-activity';
import { brnScrollAreaIsRtl, brnScrollAreaShared } from './brn-scroll-area-geometry';
import type {
	BrnScrollAreaCapture,
	BrnScrollAreaCommand,
	BrnScrollAreaContext,
	BrnScrollAreaLive,
	BrnScrollAreaPosition,
	BrnScrollAreaSnap,
	BrnScrollAreaStartScroll,
} from './brn-scroll-area-model';
import type {
	BrnScrollAreaMeasurement,
	BrnScrollAreaPointer,
	BrnScrollAreaViewportProbe,
} from './brn-scroll-area-probe';

interface BrnScrollAreaExtent {
	readonly scroll: BrnPx;
	readonly scrollSize: BrnPx;
	readonly clientSize: BrnPx;
}

function brnScrollAreaExtent(viewport: BrnScrollAreaViewportProbe, orientation: BrnOrientation): BrnScrollAreaExtent {
	return orientation === 'vertical'
		? { scroll: viewport.scrollTop, scrollSize: viewport.scrollHeight, clientSize: viewport.clientHeight }
		: { scroll: viewport.scrollLeft, scrollSize: viewport.scrollWidth, clientSize: viewport.clientWidth };
}

function brnScrollAreaClient(pointer: BrnScrollAreaPointer, orientation: BrnOrientation): BrnPx {
	return orientation === 'vertical' ? pointer.clientY : pointer.clientX;
}

interface BrnScrollAreaSnapStep<Part, Source> {
	readonly snap: BrnScrollAreaSnap;
	readonly commands: readonly BrnScrollAreaCommand<Part, Source>[];
}

function brnScrollAreaSnapOf<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	viewport: BrnScrollAreaViewportProbe | null,
): BrnScrollAreaSnapStep<Part, Source> {
	if (state.kind === 'dragging' && state.snap.kind === 'suspended') return { snap: state.snap, commands: [] };
	const part = state.parts.viewport;
	if (part === null || viewport === null) return { snap: { kind: 'kept' }, commands: [] };
	return {
		snap: { kind: 'suspended', saved: viewport.snapType },
		commands: [{ type: 'set-snap', viewport: part, value: 'none' }],
	};
}

function brnScrollAreaReplaced<Part, Source>(
	state: BrnScrollAreaLive<Part>,
): readonly BrnScrollAreaCommand<Part, Source>[] {
	if (state.kind !== 'dragging') return [];
	const thumb = state.parts.thumbs[state.orientation];
	if (thumb === null || state.capture.kind === 'not-requested') return [];
	return [{ type: 'release-pointer', thumb: thumb.part, pointerId: state.pointerId }];
}

export function brnScrollAreaPressed<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	orientation: BrnOrientation,
	pointer: BrnScrollAreaPointer,
	measurement: BrnScrollAreaMeasurement,
	startScroll: BrnScrollAreaStartScroll,
	jump: readonly BrnScrollAreaCommand<Part, Source>[] = [],
): BrnScrollAreaLiveStep<Part, Source> {
	if (!brnIsPrimaryButton(pointer.button)) return brnScrollAreaUnchanged(state);
	if (state.kind === 'dragging' && state.capture.kind === 'held') return brnScrollAreaUnchanged(state);
	const thumb = state.parts.thumbs[orientation];
	const snap = brnScrollAreaSnapOf<Part, Source>(state, measurement.viewport);
	const dragging: BrnScrollAreaLive<Part> = {
		...brnScrollAreaShared(state),
		kind: 'dragging',
		pointerId: pointer.pointerId,
		orientation,
		startPointer: brnPx(brnScrollAreaClient(pointer, orientation)),
		startScroll,
		capture: thumb === null ? { kind: 'not-requested' } : { kind: 'requested' },
		snap: snap.snap,
	};
	const capture: readonly BrnScrollAreaCommand<Part, Source>[] =
		thumb === null ? [] : [{ type: 'capture-pointer', thumb: thumb.part, pointerId: pointer.pointerId }];
	return {
		state: dragging,
		commands: [...brnScrollAreaReplaced<Part, Source>(state), ...snap.commands, ...jump, ...capture],
	};
}

export function brnScrollAreaCaptureChanged<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	thumb: Part,
	pointerId: number,
	capture: Extract<BrnScrollAreaCapture, { readonly kind: 'held' | 'lost' }>,
): BrnScrollAreaLiveStep<Part, Source> {
	if (state.kind !== 'dragging' || state.pointerId !== pointerId) return brnScrollAreaUnchanged(state);
	if (state.parts.thumbs[state.orientation]?.part !== thumb) return brnScrollAreaUnchanged(state);
	if (state.capture.kind === capture.kind) return brnScrollAreaUnchanged(state);
	return { state: { ...state, capture }, commands: [] };
}

export function brnScrollAreaTrackPressed<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	orientation: BrnOrientation,
	pointer: BrnScrollAreaPointer,
	onThumb: boolean,
	measurement: BrnScrollAreaMeasurement,
): BrnScrollAreaLiveStep<Part, Source> {
	const viewport = measurement.viewport;
	const part = state.parts.viewport;
	const axis = measurement.axes[orientation];
	if (!brnIsPrimaryButton(pointer.button) || onThumb || viewport === null || part === null)
		return brnScrollAreaUnchanged(state);
	if (axis === null) return brnScrollAreaUnchanged(state);
	const { track, thumb } = axis;
	if (thumb === null) return brnScrollAreaUnchanged(state);
	const click =
		brnScrollAreaClient(pointer, orientation) - track.start - thumb.size / 2 - track.padding + thumb.margin / 2;
	const maxThumbOffset = track.size - thumb.size - track.padding - thumb.margin;
	if (maxThumbOffset <= 0) return brnScrollAreaUnchanged(state);
	const ratio = click / maxThumbOffset;
	const extent = brnScrollAreaExtent(viewport, orientation);
	const distance = extent.scrollSize - extent.clientSize;
	const rtl = orientation === 'horizontal' && brnScrollAreaIsRtl(measurement.direction);
	const to = rtl ? -(1 - ratio) * distance : ratio * distance;
	const jump: BrnScrollAreaCommand<Part, Source> = {
		type: 'scroll-viewport',
		viewport: part,
		orientation,
		to: brnPx(to),
		report: true,
	};
	if (state.kind === 'dragging' && state.capture.kind === 'held') {
		const snap = brnScrollAreaSnapOf<Part, Source>(state, viewport);
		const held = snap.commands.length === 0 ? state : { ...state, snap: snap.snap };
		return { state: held, commands: [...snap.commands, jump] };
	}
	return brnScrollAreaPressed(state, orientation, pointer, measurement, { kind: 'awaiting-report' }, [jump]);
}

export function brnScrollAreaReleased<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	pointerId: number,
): BrnScrollAreaLiveStep<Part, Source> {
	if (state.kind !== 'dragging' || state.pointerId !== pointerId) return brnScrollAreaUnchanged(state);
	const { orientation } = state;
	const commands: BrnScrollAreaCommand<Part, Source>[] = [];
	const viewport = state.parts.viewport;
	if (state.snap.kind === 'suspended' && viewport !== null) {
		commands.push({ type: 'set-snap', viewport, value: state.snap.saved });
	}
	const thumb = state.parts.thumbs[orientation];
	if (thumb !== null && state.capture.kind === 'held') {
		commands.push({ type: 'release-pointer', thumb: thumb.part, pointerId });
	}
	const stopped = brnScrollAreaStopScrolling<Part, Source>(
		{ ...brnScrollAreaShared(state), kind: 'idle' },
		orientation,
	);
	return { state: stopped.state, commands: [...commands, ...stopped.commands] };
}

export function brnScrollAreaThumbMoved<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	pointer: BrnScrollAreaPointer,
	source: Source,
): BrnScrollAreaLiveStep<Part, Source> {
	if (state.kind !== 'dragging' || state.pointerId !== pointer.pointerId) return brnScrollAreaUnchanged(state);
	if (!brnPrimaryButtonHeld(pointer.buttons)) return brnScrollAreaReleased(state, pointer.pointerId);
	return { state, commands: [{ type: 'measure-drag', pointer, source }] };
}

export function brnScrollAreaDragMeasured<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	pointer: BrnScrollAreaPointer,
	measurement: BrnScrollAreaMeasurement,
	source: Source,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	if (state.kind !== 'dragging' || state.pointerId !== pointer.pointerId) return brnScrollAreaUnchanged(state);
	const { orientation } = state;
	const viewport = measurement.viewport;
	const part = state.parts.viewport;
	const axis = measurement.axes[orientation];
	if (viewport === null || part === null || axis === null) return brnScrollAreaUnchanged(state);
	const { track, thumb } = axis;
	if (thumb === null) return brnScrollAreaUnchanged(state);
	const maxThumbOffset = track.size - thumb.size - track.padding - thumb.margin;
	const delta = brnScrollAreaClient(pointer, orientation) - state.startPointer;
	const ratio = maxThumbOffset <= 0 ? 0 : delta / maxThumbOffset;
	const extent = brnScrollAreaExtent(viewport, orientation);
	const start = state.startScroll.kind === 'reported' ? state.startScroll.scroll : extent.scroll;
	const to = start + ratio * (extent.scrollSize - extent.clientSize);
	const step: BrnScrollAreaLiveStep<Part, Source> = {
		state,
		commands: [
			{ type: 'scroll-viewport', viewport: part, orientation, to: brnPx(to), report: false },
			{ type: 'prevent-default', source },
		],
	};
	return brnScrollAreaStartScrolling(step, orientation, context);
}

export function brnScrollAreaWheeled<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	orientation: BrnOrientation,
	delta: BrnPx,
	ctrlKey: boolean,
	measurement: BrnScrollAreaMeasurement,
	source: Source,
): BrnScrollAreaLiveStep<Part, Source> {
	const viewport = measurement.viewport;
	const part = state.parts.viewport;
	if (viewport === null || part === null || ctrlKey || delta === 0) return brnScrollAreaUnchanged(state);
	const extent = brnScrollAreaExtent(viewport, orientation);
	const max = extent.scrollSize - extent.clientSize;
	const rtl = orientation === 'horizontal' && brnScrollAreaIsRtl(measurement.direction);
	const min = rtl ? -max : 0;
	const top = rtl ? 0 : max;
	if ((extent.scroll <= min && delta < 0) || (extent.scroll >= top && delta > 0)) return brnScrollAreaUnchanged(state);
	return {
		state,
		commands: [
			{ type: 'prevent-default', source },
			{
				type: 'scroll-viewport',
				viewport: part,
				orientation,
				to: brnPx(Math.min(top, Math.max(min, extent.scroll + delta))),
				report: true,
			},
		],
	};
}

export function brnScrollAreaStartOf(
	measurement: BrnScrollAreaMeasurement,
	orientation: BrnOrientation,
): BrnScrollAreaStartScroll {
	const viewport = measurement.viewport;
	return {
		kind: 'reported',
		scroll: brnPx(viewport === null ? 0 : brnScrollAreaExtent(viewport, orientation).scroll),
	};
}

export function brnScrollAreaJumpReported<Part>(
	state: BrnScrollAreaLive<Part>,
	position: BrnScrollAreaPosition,
): BrnScrollAreaLive<Part> {
	if (state.kind !== 'dragging' || state.startScroll.kind === 'reported') return state;
	const scroll = state.orientation === 'vertical' ? position.y : position.x;
	return { ...state, startScroll: { kind: 'reported', scroll } };
}
