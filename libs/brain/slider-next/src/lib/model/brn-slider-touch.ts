import type {
	BrnSliderContext,
	BrnSliderEvent,
	BrnSliderGesture,
	BrnSliderPressInput,
	BrnSliderState,
	BrnSliderStep,
} from './brn-slider-model';
import { brnSliderDragged, brnSliderReleased } from './brn-slider-pointer';
import { BRN_SLIDER_ACCEPTED, brnSliderIgnored } from './brn-slider-results';

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;
type Pressed = Extract<BrnSliderGesture, { readonly kind: 'pressed' }>;
type TouchMoving<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'touch-moved' }>;

function followed(input: BrnSliderPressInput, identifier: number | null): boolean {
	switch (input.kind) {
		case 'pointer':
		case 'touch-pending': {
			return false;
		}
		case 'touch-tracked': {
			return identifier === null || input.identifier === identifier;
		}
	}
}

function trackedBy(state: Live, identifier: number): Pressed | null {
	const gesture = state.gesture;
	return gesture.kind === 'pressed' && followed(gesture.input, identifier) ? gesture : null;
}

export function brnSliderTouched<Cause>(
	state: Live,
	identifier: number,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle' || gesture.input.kind !== 'touch-pending' || context.disabled) {
		return brnSliderIgnored(state);
	}
	return {
		state: { ...state, gesture: { ...gesture, input: { kind: 'touch-tracked', identifier } } },
		commands: [{ type: 'watch-touch', identifier }],
		result: BRN_SLIDER_ACCEPTED,
	};
}

export function brnSliderTouchMoved<Cause>(
	state: Live,
	event: TouchMoving<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = trackedBy(state, event.identifier);
	if (gesture === null) return brnSliderIgnored(state);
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
