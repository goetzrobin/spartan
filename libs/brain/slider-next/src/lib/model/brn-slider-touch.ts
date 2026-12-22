import { brnSliderAsked } from './brn-slider-ask';
import type {
	BrnSliderCommand,
	BrnSliderContext,
	BrnSliderEvent,
	BrnSliderGesture,
	BrnSliderPressInput,
	BrnSliderState,
	BrnSliderStep,
} from './brn-slider-model';
import {
	brnSliderDragged,
	brnSliderDragOf,
	brnSliderEnded,
	brnSliderReleased,
	brnSliderStarted,
} from './brn-slider-pointer';
import { brnSliderFingerOf } from './brn-slider-press-input';
import { BRN_SLIDER_ACCEPTED, brnSliderIgnored } from './brn-slider-results';

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;
type Pressed = Extract<BrnSliderGesture, { readonly kind: 'pressed' }>;
type Started = Extract<BrnSliderPressInput, { readonly kind: 'touch-started' }>;
type Dragged = Extract<BrnSliderPressInput, { readonly kind: 'touch-dragged' }>;
type Touching<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'control-touched' }>;
type TouchMoving<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'touch-moved' }>;

const MOVES_BEFORE_DRAG = 2;

function trackedBy(state: Live, identifier: number): Pressed | null {
	const gesture = state.gesture;
	return gesture.kind === 'pressed' && brnSliderFingerOf(gesture) === identifier ? gesture : null;
}

function touchStarted<Cause>(state: Live, event: Touching<Cause>, context: BrnSliderContext): BrnSliderStep<Cause> {
	const { identifier } = event;
	const started = brnSliderStarted(state, event, { kind: 'touch-started', identifier, moves: 0 }, context);
	if (started === null) return brnSliderIgnored(state);
	const { gesture, result } = started;
	const prior = brnSliderEnded(state, event.cause, context);
	const watch: readonly BrnSliderCommand<Cause>[] =
		brnSliderFingerOf(state.gesture) === identifier ? [] : [{ type: 'watch-touch', identifier }];
	const asked = brnSliderAsked({ ...prior.state, gesture }, { ...result, reason: 'track-press' }, event.cause, context);
	return {
		state: asked.state,
		commands: [
			...prior.commands,
			{ type: 'focus-thumb', index: result.thumbIndex, visible: false },
			...asked.commands,
			...watch,
		],
		result: BRN_SLIDER_ACCEPTED,
	};
}

export function brnSliderTouched<Cause>(
	state: Live,
	event: Touching<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle' || gesture.input.kind !== 'touch-pending') return touchStarted(state, event, context);
	if (context.disabled) return brnSliderIgnored(state);
	const { identifier } = event;
	const input = { kind: 'touch-tracked', pointerId: gesture.input.pointerId, identifier } as const;
	return {
		state: { ...state, gesture: { ...gesture, input } },
		commands: [{ type: 'watch-touch', identifier }],
		result: BRN_SLIDER_ACCEPTED,
	};
}

function startedMoved<Cause>(
	state: Live,
	gesture: Pressed,
	input: Started,
	event: TouchMoving<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const moves = input.moves + 1;
	const drag = brnSliderDragOf(gesture, event, context);
	const next: Started | Dragged =
		drag.kind === 'dragged' && moves > MOVES_BEFORE_DRAG
			? { kind: 'touch-dragged', identifier: input.identifier }
			: { ...input, moves };
	const counted: Live = { ...state, gesture: { ...gesture, input: next } };
	return { ...brnSliderDragged(counted, drag, event.cause, context), result: BRN_SLIDER_ACCEPTED };
}

export function brnSliderTouchMoved<Cause>(
	state: Live,
	event: TouchMoving<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = trackedBy(state, event.identifier);
	if (gesture === null) return brnSliderIgnored(state);
	if (gesture.input.kind === 'touch-started') return startedMoved(state, gesture, gesture.input, event, context);
	return brnSliderDragged(state, brnSliderDragOf(gesture, event, context), event.cause, context);
}

export function brnSliderTouchEnded<Cause>(
	state: Live,
	cause: Cause,
	identifier: number,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	if (trackedBy(state, identifier) === null) return brnSliderIgnored(state);
	return { ...brnSliderEnded(state, cause, context), result: BRN_SLIDER_ACCEPTED };
}

export function brnSliderPointerCancelled<Cause>(
	state: Live,
	cause: Cause,
	pointerId: number,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	if (brnSliderFingerOf(state.gesture) !== null) return brnSliderIgnored(state);
	return brnSliderReleased(state, cause, pointerId, context);
}
