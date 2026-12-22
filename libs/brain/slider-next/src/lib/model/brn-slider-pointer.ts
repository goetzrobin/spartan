import { brnSliderAsked } from './brn-slider-ask';
import { type BrnSliderDrag, brnSliderDragOf, brnSliderStarted } from './brn-slider-finger';
import type {
	BrnSliderCommand,
	BrnSliderContext,
	BrnSliderEvent,
	BrnSliderGesture,
	BrnSliderGrab,
	BrnSliderState,
	BrnSliderStep,
} from './brn-slider-model';
import { BRN_SLIDER_IDLE, BRN_SLIDER_QUIET } from './brn-slider-model';
import { brnSliderFingerOf, brnSliderPointerOf, brnSliderPressInputOf } from './brn-slider-press-input';
import { BRN_SLIDER_ACCEPTED, brnSliderIgnored } from './brn-slider-results';

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;
type Pressed = Extract<BrnSliderGesture, { readonly kind: 'pressed' }>;
type Pressing<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'control-pressed' }>;
type Moving<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'pointer-moved' }>;

const PRIMARY_BUTTON = 0;
const NO_BUTTONS = 0;
const BRN_SLIDER_LOOSE: BrnSliderGrab = { kind: 'thumb', offset: null };

function watchedPress(gesture: BrnSliderGesture, pointerId: number): number | null {
	const watched = brnSliderFingerOf(gesture) === null && brnSliderPointerOf(gesture) === pointerId;
	return watched && gesture.kind === 'pressed' ? gesture.press : null;
}

export function brnSliderPressed<Cause>(
	state: Live,
	event: Pressing<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	if (event.prevented || event.button !== PRIMARY_BUTTON) return brnSliderIgnored(state);
	const input = brnSliderPressInputOf(event.pointerType, event.pointerId);
	const started = brnSliderStarted(state, event, input, context);
	if (started === null) return brnSliderIgnored(state);
	const watched = watchedPress(state.gesture, event.pointerId);
	const gesture: Pressed = watched === null ? started.gesture : { ...started.gesture, press: watched };
	const watch: readonly BrnSliderCommand<Cause>[] =
		watched === null ? [{ type: 'watch-pointer', press: gesture.press }] : [];
	const focus: BrnSliderCommand<Cause> =
		event.focusedThumb === started.focusIndex
			? { type: 'prevent-default', cause: event.cause }
			: { type: 'focus-thumb', index: started.focusIndex, visible: false };
	const prior = brnSliderEnded(state, event.cause, context);
	const pressed: Live = { ...prior.state, presses: Math.max(state.presses, gesture.press), gesture };
	const asked =
		started.proposal === null
			? { state: pressed, commands: [] }
			: brnSliderAsked(pressed, { ...started.proposal, reason: 'track-press' }, event.cause, context);
	return {
		state: asked.state,
		commands: [
			...prior.commands,
			focus,
			...asked.commands,
			{ type: 'capture-pointer', pointerId: event.pointerId },
			...watch,
		],
		result: BRN_SLIDER_ACCEPTED,
	};
}

export interface BrnSliderEnded<Cause> {
	readonly state: Live;
	readonly commands: readonly BrnSliderCommand<Cause>[];
}

function releaseOf<Cause>(gesture: BrnSliderGesture): readonly BrnSliderCommand<Cause>[] {
	const pointerId = brnSliderPointerOf(gesture);
	return pointerId === null ? [] : [{ type: 'release-pointer', pointerId }];
}

export function brnSliderEnded<Cause>(state: Live, cause: Cause, context: BrnSliderContext): BrnSliderEnded<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle') return { state, commands: [] };
	const applied = context.disabled ? null : gesture.applied;
	const complete = applied !== null && (typeof applied === 'number' || applied.length === context.values.length);
	const commit: readonly BrnSliderCommand<Cause>[] =
		applied !== null && complete ? [{ type: 'commit-change', value: applied, cause, reason: gesture.reason }] : [];
	return {
		state: { ...state, active: null, gesture: BRN_SLIDER_IDLE },
		commands: [...commit, ...releaseOf<Cause>(gesture)],
	};
}

export function brnSliderReleased<Cause>(
	state: Live,
	cause: Cause,
	pointerId: number,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	if (brnSliderPointerOf(state.gesture) !== pointerId) return brnSliderIgnored(state);
	return { ...brnSliderEnded(state, cause, context), result: BRN_SLIDER_ACCEPTED };
}

export function brnSliderMoved<Cause>(
	state: Live,
	event: Moving<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle' || brnSliderPointerOf(gesture) !== event.pointerId) return brnSliderIgnored(state);
	if (event.buttons === NO_BUTTONS) return brnSliderReleased(state, event.cause, event.pointerId, context);
	return brnSliderDragged(state, brnSliderDragOf(state.thumbs, gesture, event, context), event.cause, context);
}

export function brnSliderDragged<Cause>(
	state: Live,
	drag: BrnSliderDrag,
	cause: Cause,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	switch (drag.kind) {
		case 'disabled': {
			return { ...brnSliderEnded(state, cause, context), result: BRN_SLIDER_ACCEPTED };
		}
		case 'no-value': {
			if (gesture.kind === 'idle' || gesture.applied === null) return brnSliderIgnored(state);
			return { state: { ...state, gesture: { ...gesture, applied: null } }, commands: [], result: BRN_SLIDER_ACCEPTED };
		}
		case 'held': {
			return brnSliderIgnored(state);
		}
		case 'dragged': {
			const asked = brnSliderAsked(state, { ...drag.result, reason: 'drag' }, cause, context);
			return { state: asked.state, commands: asked.commands, result: BRN_SLIDER_ACCEPTED };
		}
	}
}

export function brnSliderPointerSettled<Cause>(
	state: Live,
	event: Extract<BrnSliderEvent<Cause>, { readonly type: 'change-settled' }>,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle' || !event.taken) return brnSliderIgnored(state);
	const applied = { ...gesture, applied: event.value, reason: event.reason };
	const rendered = state.thumbs[event.thumbIndex] !== undefined;
	const next: Pressed = event.swapped
		? { ...applied, thumbIndex: event.thumbIndex, grab: rendered ? gesture.grab : BRN_SLIDER_LOOSE }
		: applied;
	const focus: readonly BrnSliderCommand<Cause>[] = event.swapped
		? [{ type: 'focus-thumb', index: event.thumbIndex, visible: false }]
		: [];
	return { state: { ...state, gesture: next }, commands: focus, result: BRN_SLIDER_ACCEPTED };
}

export function brnSliderDisabled<Cause>(state: Live, disabled: boolean): BrnSliderStep<Cause> {
	const quiet = state.gesture.kind === 'idle' && state.active === null && state.ask.kind === 'quiet';
	if (!disabled || quiet) return brnSliderIgnored(state);
	const blur: readonly BrnSliderCommand<Cause>[] =
		state.active === null ? [] : [{ type: 'blur-thumb', index: state.active }];
	return {
		state: { ...state, active: null, gesture: BRN_SLIDER_IDLE, ask: BRN_SLIDER_QUIET },
		commands: [...releaseOf<Cause>(state.gesture), ...blur],
		result: BRN_SLIDER_ACCEPTED,
	};
}

export function brnSliderMousePressed<Cause>(state: Live, cause: Cause, button: number): BrnSliderStep<Cause> {
	if (state.gesture.kind === 'idle' || button !== PRIMARY_BUTTON) return brnSliderIgnored(state);
	return { state, commands: [{ type: 'prevent-default', cause }], result: BRN_SLIDER_ACCEPTED };
}
