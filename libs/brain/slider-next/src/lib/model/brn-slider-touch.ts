import type { BrnSliderContext, BrnSliderEvent, BrnSliderState, BrnSliderStep } from './brn-slider-model';
import { brnSliderDragged, brnSliderReleased } from './brn-slider-pointer';
import { BRN_SLIDER_ACCEPTED, brnSliderIgnored } from './brn-slider-results';

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;
type TouchMoving<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'touch-moved' }>;

export function brnSliderTouched<Cause>(
	state: Live,
	identifier: number,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle' || !gesture.touchLike || gesture.touchId !== null || context.disabled) {
		return brnSliderIgnored(state);
	}
	return {
		state: { ...state, gesture: { ...gesture, touchId: identifier } },
		commands: [{ type: 'watch-touch', identifier }],
		result: BRN_SLIDER_ACCEPTED,
	};
}

export function brnSliderTouchMoved<Cause>(
	state: Live,
	event: TouchMoving<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle' || gesture.touchId !== event.identifier) return brnSliderIgnored(state);
	return brnSliderDragged(state, gesture, event.cause, event.point, event.edges, context);
}

export function brnSliderTouchEnded<Cause>(
	state: Live,
	cause: Cause,
	identifier: number,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle' || gesture.touchId !== identifier) return brnSliderIgnored(state);
	return brnSliderReleased(state, cause, gesture.pointerId, context);
}

export function brnSliderPointerCancelled<Cause>(
	state: Live,
	cause: Cause,
	pointerId: number,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	const tracked = gesture.kind === 'pressed' && gesture.pointerId === pointerId && gesture.touchId !== null;
	if (tracked) return brnSliderIgnored(state);
	return brnSliderReleased(state, cause, pointerId, context);
}
