import {
	type BrnScrollAreaLiveStep,
	brnScrollAreaPositionReached,
	brnScrollAreaScrollEndRestarted,
	brnScrollAreaUnchanged,
	brnScrollAreaWaitEnded,
} from './brn-scroll-area-activity';
import { brnScrollAreaMeasured, brnScrollAreaSameHidden } from './brn-scroll-area-geometry';
import {
	brnScrollAreaPressed,
	brnScrollAreaReleased,
	brnScrollAreaThumbMoved,
	brnScrollAreaTrackPressed,
	brnScrollAreaWheeled,
} from './brn-scroll-area-gestures';
import type {
	BrnScrollAreaContext,
	BrnScrollAreaEvent,
	BrnScrollAreaLive,
	BrnScrollAreaMeasurement,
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
} from './brn-scroll-area-parts';

function laidOut<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	measurement: BrnScrollAreaMeasurement,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	const next = brnScrollAreaMeasured(state, measurement, context);
	if (brnScrollAreaSameHidden(next.hidden, state.hidden)) return { state: next, commands: [] };
	return { state: next, commands: [{ type: 'measure', timing: 'after-render' }] };
}

function scrolled<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	measurement: BrnScrollAreaMeasurement,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	const viewport = measurement.viewport;
	if (viewport === null) return brnScrollAreaUnchanged(state);
	const step = laidOut<Part, Source>(state, measurement, context);
	const user = state.pointer === 'touch' || state.source.kind === 'user';
	const handled = user
		? brnScrollAreaPositionReached(step, { x: viewport.scrollLeft, y: viewport.scrollTop }, context)
		: step;
	return brnScrollAreaScrollEndRestarted(handled, context);
}

function live<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	event: BrnScrollAreaEvent<Part, Source>,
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
		case 'animations-settled': {
			if (state.parts.viewport !== event.viewport) return brnScrollAreaUnchanged(state);
			return { state, commands: [{ type: 'measure', timing: 'now' }] };
		}
		case 'threshold-changed': {
			return { state, commands: [{ type: 'measure', timing: 'after-render' }] };
		}
		case 'measured': {
			return laidOut(state, event.measurement, context);
		}
		case 'scrolled': {
			return scrolled(state, event.measurement, context);
		}
		case 'gesture-scrolled': {
			return brnScrollAreaPositionReached({ state, commands: [] }, event.position, context);
		}
		case 'hover-detected': {
			return { state: { ...state, hovering: true }, commands: [] };
		}
		case 'viewport-interacted': {
			return { state: { ...state, source: { kind: 'user' } }, commands: [] };
		}
		case 'pointer-moved': {
			const hovering = event.pointerType === 'touch' ? state.hovering : event.inside;
			return { state: { ...state, pointer: event.pointerType, hovering }, commands: [] };
		}
		case 'pointer-pressed': {
			return { state: { ...state, pointer: event.pointerType }, commands: [] };
		}
		case 'pointer-left': {
			return { state: { ...state, hovering: false }, commands: [] };
		}
		case 'track-pressed': {
			return brnScrollAreaTrackPressed(
				state,
				event.orientation,
				event.pointer,
				event.onThumb,
				event.holdsCapture,
				event.measurement,
			);
		}
		case 'thumb-pressed': {
			return brnScrollAreaPressed(state, event.orientation, event.pointer, event.holdsCapture, event.measurement, null);
		}
		case 'thumb-moved': {
			return brnScrollAreaThumbMoved(state, event.pointer, event.measurement, event.source, context);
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
		case 'destroyed': {
			return brnScrollAreaUnchanged(state);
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
