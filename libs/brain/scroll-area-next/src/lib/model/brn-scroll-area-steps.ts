import type { BrnPointerType } from '@spartan-ng/brain/core';
import {
	type BrnScrollAreaLiveStep,
	brnScrollAreaPositionReached,
	brnScrollAreaScrollEndRestarted,
	brnScrollAreaUnchanged,
	brnScrollAreaWaitEnded,
} from './brn-scroll-area-activity';
import { brnScrollAreaMeasured, brnScrollAreaSameHidden } from './brn-scroll-area-geometry';
import {
	brnScrollAreaCaptureChanged,
	brnScrollAreaDragMeasured,
	brnScrollAreaJumpReported,
	brnScrollAreaPressed,
	brnScrollAreaReleased,
	brnScrollAreaStartOf,
	brnScrollAreaThumbMoved,
	brnScrollAreaTrackPressed,
	brnScrollAreaWheeled,
} from './brn-scroll-area-gestures';
import type {
	BrnScrollAreaContext,
	BrnScrollAreaEvent,
	BrnScrollAreaLive,
	BrnScrollAreaState,
	BrnScrollAreaStep,
} from './brn-scroll-area-model';
import {
	brnScrollAreaPartAttached,
	brnScrollAreaPartDetached,
	brnScrollAreaScrollbarAttached,
	brnScrollAreaScrollbarChanged,
	brnScrollAreaScrollbarDetached,
	brnScrollAreaThumbAttached,
	brnScrollAreaThumbDetached,
	brnScrollAreaViewportMounted,
} from './brn-scroll-area-parts';
import type { BrnScrollAreaMeasurement, BrnScrollAreaReading } from './brn-scroll-area-probe';
import {
	brnScrollAreaSourceInteracted,
	brnScrollAreaSourcePointed,
	brnScrollAreaUserScrolling,
} from './brn-scroll-area-source';

function laidOut<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	measurement: BrnScrollAreaMeasurement,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	const next = brnScrollAreaMeasured(state, measurement, context);
	if (brnScrollAreaSameHidden(next.hidden, state.hidden)) return { state: next, commands: [] };
	return { state: next, commands: [{ type: 'measure', timing: 'after-render' }] };
}

function read<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	reading: BrnScrollAreaReading,
	apply: (measurement: BrnScrollAreaMeasurement) => BrnScrollAreaLiveStep<Part, Source>,
): BrnScrollAreaLiveStep<Part, Source> {
	switch (reading.kind) {
		case 'unrendered': {
			return brnScrollAreaUnchanged(state);
		}
		case 'rendered': {
			return apply(reading);
		}
	}
}

function scrolled<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	measurement: BrnScrollAreaMeasurement,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	const viewport = measurement.viewport;
	if (viewport === null) return brnScrollAreaUnchanged(state);
	const step = laidOut<Part, Source>(state, measurement, context);
	const handled = brnScrollAreaUserScrolling(state.source)
		? brnScrollAreaPositionReached(step, { x: viewport.scrollLeft, y: viewport.scrollTop }, context)
		: step;
	return brnScrollAreaScrollEndRestarted(handled, context);
}

function hovered<Part, Source>(state: BrnScrollAreaLive<Part>, hovering: boolean): BrnScrollAreaLiveStep<Part, Source> {
	return state.hovering === hovering ? brnScrollAreaUnchanged(state) : { state: { ...state, hovering }, commands: [] };
}

function pointerSet<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	pointer: BrnPointerType,
): BrnScrollAreaLiveStep<Part, Source> {
	const source = brnScrollAreaSourcePointed(state.source, pointer);
	return source === state.source ? brnScrollAreaUnchanged(state) : { state: { ...state, source }, commands: [] };
}

function live<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	event: Exclude<BrnScrollAreaEvent<Part, Source>, { readonly type: 'destroyed' }>,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	switch (event.type) {
		case 'part-attached': {
			return brnScrollAreaPartAttached(state, event.name, event.part);
		}
		case 'part-detached': {
			return brnScrollAreaPartDetached(state, event.name, event.part);
		}
		case 'scrollbar-attached': {
			return brnScrollAreaScrollbarAttached(state, event.orientation, event.part, event.keepMounted);
		}
		case 'scrollbar-changed': {
			return brnScrollAreaScrollbarChanged(state, event.orientation, event.part, event.keepMounted);
		}
		case 'scrollbar-detached': {
			return brnScrollAreaScrollbarDetached(state, event.part);
		}
		case 'thumb-attached': {
			return brnScrollAreaThumbAttached(state, event.orientation, event.part, event.scrollbar);
		}
		case 'thumb-detached': {
			return brnScrollAreaThumbDetached(state, event.part);
		}
		case 'measured': {
			return read(state, event.reading, (measurement) => laidOut(state, measurement, context));
		}
		case 'scrolled': {
			return read(state, event.reading, (measurement) => scrolled(state, measurement, context));
		}
		case 'gesture-scrolled': {
			return brnScrollAreaPositionReached(
				{ state: brnScrollAreaJumpReported(state, event.position), commands: [] },
				event.position,
				context,
			);
		}
		case 'viewport-mounted': {
			return brnScrollAreaViewportMounted(state, event.viewport, context.animationsDelay);
		}
		case 'hover-probed': {
			if (state.parts.viewport !== event.viewport) return brnScrollAreaUnchanged(state);
			return hovered(state, event.hovering || state.hovering);
		}
		case 'viewport-interacted': {
			const source = brnScrollAreaSourceInteracted(state.source);
			return source === state.source ? brnScrollAreaUnchanged(state) : { state: { ...state, source }, commands: [] };
		}
		case 'pointer-moved': {
			const pointed = pointerSet<Part, Source>(state, event.pointerType);
			return event.pointerType === 'touch' ? pointed : hovered(pointed.state, event.inside);
		}
		case 'pointer-pressed': {
			return pointerSet(state, event.pointerType);
		}
		case 'pointer-left': {
			return hovered(state, false);
		}
		case 'track-pressed': {
			return brnScrollAreaTrackPressed(state, event.orientation, event.pointer, event.onThumb, event.measurement);
		}
		case 'thumb-pressed': {
			return brnScrollAreaPressed(
				state,
				event.orientation,
				event.pointer,
				event.measurement,
				brnScrollAreaStartOf(event.measurement, event.orientation),
			);
		}
		case 'thumb-moved': {
			return brnScrollAreaThumbMoved(state, event.pointer, event.source);
		}
		case 'drag-measured': {
			return brnScrollAreaDragMeasured(state, event.pointer, event.measurement, event.source, context);
		}
		case 'capture-gained': {
			return brnScrollAreaCaptureChanged(state, event.thumb, event.pointerId, { kind: 'held' });
		}
		case 'capture-lost': {
			return brnScrollAreaCaptureChanged(state, event.thumb, event.pointerId, { kind: 'lost' });
		}
		case 'capture-read': {
			const capture = event.held ? ({ kind: 'held' } as const) : ({ kind: 'lost' } as const);
			return brnScrollAreaCaptureChanged(state, event.thumb, event.pointerId, capture);
		}
		case 'pointer-released': {
			return brnScrollAreaReleased(state, event.pointerId);
		}
		case 'pointer-cancelled': {
			return brnScrollAreaReleased(state, event.pointerId);
		}
		case 'scrollbar-wheeled': {
			return brnScrollAreaWheeled(
				state,
				event.orientation,
				event.delta,
				event.ctrlKey,
				event.measurement,
				event.source,
			);
		}
		case 'scrollbar-mouse-pressed': {
			return { state, commands: [{ type: 'prevent-default', source: event.source }] };
		}
		case 'wait-ended': {
			return brnScrollAreaWaitEnded(state, event.wait);
		}
	}
}

export function nextBrnScrollAreaState<Part, Source>(
	state: BrnScrollAreaState<Part>,
	event: BrnScrollAreaEvent<Part, Source>,
	context: BrnScrollAreaContext,
): BrnScrollAreaStep<Part, Source> {
	if (state.kind === 'destroyed') return { state, commands: [] };
	if (event.type === 'destroyed') return { state: { kind: 'destroyed' }, commands: [] };
	return live(state, event, context);
}
