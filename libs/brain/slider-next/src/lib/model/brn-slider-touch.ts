import { brnSliderAsked } from './brn-slider-ask';
import { brnSliderDragOf, brnSliderStarted } from './brn-slider-finger';
import type {
	BrnSliderContact,
	BrnSliderContext,
	BrnSliderEvent,
	BrnSliderGesture,
	BrnSliderPressInput,
	BrnSliderState,
	BrnSliderStep,
} from './brn-slider-model';
import { brnSliderRangeModeOf } from './brn-slider-model';
import { brnSliderDragged, brnSliderEnded, brnSliderReleased } from './brn-slider-pointer';
import { brnSliderFingerOf } from './brn-slider-press-input';
import { BRN_SLIDER_ACCEPTED, brnSliderIgnored } from './brn-slider-results';

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;
type Pressed = Extract<BrnSliderGesture, { readonly kind: 'pressed' }>;
type Started = Extract<BrnSliderPressInput, { readonly kind: 'touch-started' }>;
type Dragged = Extract<BrnSliderPressInput, { readonly kind: 'touch-dragged' }>;
type Touching<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'control-touched' }>;
type TouchMoving<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'touch-moved' }>;

function afterMove(input: Started): Started | Dragged {
	const { identifier, moves } = input;
	switch (moves) {
		case 0: {
			return { ...input, moves: 1 };
		}
		case 1: {
			return { ...input, moves: 2 };
		}
		case 2: {
			return { kind: 'touch-dragged', identifier };
		}
	}
}

function trackedBy(state: Live, identifier: number): Pressed | null {
	const gesture = state.gesture;
	return gesture.kind === 'pressed' && brnSliderFingerOf(gesture) === identifier ? gesture : null;
}

function withoutOffset(contact: BrnSliderContact, context: BrnSliderContext): BrnSliderContact {
	const whole = brnSliderRangeModeOf(context) === 'only';
	return whole || contact.on.kind !== 'thumb' ? contact : { ...contact, on: { kind: 'track' } };
}

function touchStarted<Cause>(state: Live, event: Touching<Cause>, context: BrnSliderContext): BrnSliderStep<Cause> {
	const { identifier } = event;
	const started = brnSliderStarted(
		state,
		withoutOffset(event, context),
		{ kind: 'touch-started', identifier, moves: 0 },
		context,
	);
	if (started === null) return brnSliderIgnored(state);
	const { gesture, proposal } = started;
	const prior = brnSliderEnded(state, event.cause, context);
	const pressed: Live = { ...prior.state, presses: gesture.press, gesture };
	const asked =
		proposal === null
			? { state: pressed, commands: [] }
			: brnSliderAsked(pressed, { ...proposal, reason: 'track-press' }, event.cause, context);
	return {
		state: asked.state,
		commands: [
			...prior.commands,
			{ type: 'focus-thumb', index: gesture.thumbIndex, visible: false },
			...asked.commands,
			{ type: 'watch-touch', identifier, press: gesture.press },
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
		commands: [{ type: 'watch-touch', identifier, press: gesture.press }],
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
	const drag = brnSliderDragOf(gesture, event, context);
	const next = afterMove(input);
	const found = drag.kind === 'dragged' || next.kind === 'touch-started';
	const counted: Live = { ...state, gesture: { ...gesture, input: found ? next : input } };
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
