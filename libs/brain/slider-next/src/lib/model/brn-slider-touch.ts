import { brnSliderAsked } from './brn-slider-ask';
import type {
	BrnSliderContext,
	BrnSliderEvent,
	BrnSliderGesture,
	BrnSliderPressInput,
	BrnSliderState,
	BrnSliderStep,
} from './brn-slider-model';
import { brnSliderDragged, brnSliderReleased, brnSliderStarted } from './brn-slider-pointer';
import { BRN_SLIDER_ACCEPTED, brnSliderIgnored } from './brn-slider-results';

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;
type Pressed = Extract<BrnSliderGesture, { readonly kind: 'pressed' }>;
type Started = Extract<BrnSliderPressInput, { readonly kind: 'touch-started' }>;
type Touching<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'control-touched' }>;
type TouchMoving<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'touch-moved' }>;

const MOVES_BEFORE_DRAG = 2;

function followed(input: BrnSliderPressInput, identifier: number | null): boolean {
	switch (input.kind) {
		case 'pointer':
		case 'touch-pending': {
			return false;
		}
		case 'touch-tracked':
		case 'touch-started':
		case 'touch-dragged': {
			return identifier === null || input.identifier === identifier;
		}
	}
}

function trackedBy(state: Live, identifier: number): Pressed | null {
	const gesture = state.gesture;
	return gesture.kind === 'pressed' && followed(gesture.input, identifier) ? gesture : null;
}

function touchStarted<Cause>(state: Live, event: Touching<Cause>, context: BrnSliderContext): BrnSliderStep<Cause> {
	const { identifier } = event;
	const by = { pointerId: null, input: { kind: 'touch-started', identifier, moves: 0 } } as const;
	const started = brnSliderStarted(state, event, by, context);
	if (started === null) return brnSliderIgnored(state);
	const { gesture, result } = started;
	const asked = brnSliderAsked({ ...state, gesture }, { ...result, reason: 'track-press' }, event.cause, context);
	return {
		state: asked.state,
		commands: [
			{ type: 'focus-thumb', index: result.thumbIndex, visible: false },
			...asked.commands,
			{ type: 'watch-touch', identifier },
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
	if (gesture.kind === 'idle') return touchStarted(state, event, context);
	if (gesture.input.kind !== 'touch-pending' || context.disabled) return brnSliderIgnored(state);
	const { identifier } = event;
	return {
		state: { ...state, gesture: { ...gesture, input: { kind: 'touch-tracked', identifier } } },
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
	const waiting: Pressed = { ...gesture, input: { ...input, moves } };
	const next: Pressed =
		moves > MOVES_BEFORE_DRAG
			? { ...gesture, input: { kind: 'touch-dragged', identifier: input.identifier } }
			: waiting;
	const step = brnSliderDragged({ ...state, gesture: next }, next, event.cause, event.point, event.edges, context);
	if (step.result.decision === 'accepted') return step;
	return { state: { ...state, gesture: waiting }, commands: [], result: BRN_SLIDER_ACCEPTED };
}

export function brnSliderTouchMoved<Cause>(
	state: Live,
	event: TouchMoving<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = trackedBy(state, event.identifier);
	if (gesture === null) return brnSliderIgnored(state);
	if (gesture.input.kind === 'touch-started') return startedMoved(state, gesture, gesture.input, event, context);
	return brnSliderDragged(state, gesture, event.cause, event.point, event.edges, context);
}

export function brnSliderTouchEnded<Cause>(
	state: Live,
	cause: Cause,
	identifier: number,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = trackedBy(state, identifier);
	if (gesture === null) return brnSliderIgnored(state);
	return brnSliderReleased(state, cause, gesture.pointerId, context);
}

export function brnSliderPointerCancelled<Cause>(
	state: Live,
	cause: Cause,
	pointerId: number,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	const tracked = gesture.kind === 'pressed' && gesture.pointerId === pointerId && followed(gesture.input, null);
	if (tracked) return brnSliderIgnored(state);
	return brnSliderReleased(state, cause, pointerId, context);
}
