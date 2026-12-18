import type { BrnPx } from '@spartan-ng/brain/core';
import { brnSliderCollision, type BrnSliderCollisionResult } from './brn-slider-collision';
import type {
	BrnSliderCommand,
	BrnSliderContext,
	BrnSliderEdges,
	BrnSliderEvent,
	BrnSliderGesture,
	BrnSliderState,
	BrnSliderStep,
	BrnSliderThumbHit,
} from './brn-slider-model';
import { BRN_SLIDER_IDLE } from './brn-slider-model';
import {
	brnSliderClamp,
	brnSliderIsArray,
	brnSliderKeepsDistance,
	brnSliderRoundToStep,
	brnSliderValuesEqual,
} from './brn-slider-numbers';

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;
type Pressed = Extract<BrnSliderGesture, { readonly kind: 'pressed' }>;
type Pressing<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'control-pressed' }>;
type Moving<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'pointer-moved' }>;

const PRIMARY_BUTTON = 0;
const NO_BUTTONS = 0;
const DRAG_THRESHOLD = 2;
const HALF = 2;
const NONE = -1;

export const BRN_SLIDER_IGNORED = { decision: 'ignored' } as const;
export const BRN_SLIDER_ACCEPTED = { decision: 'accepted' } as const;

export function brnSliderIgnored<Cause>(state: BrnSliderState): BrnSliderStep<Cause> {
	return { state, commands: [], result: BRN_SLIDER_IGNORED };
}

function finger(
	gesture: Pressed,
	context: BrnSliderContext,
	point: BrnPx,
	edges: BrnSliderEdges,
): BrnSliderCollisionResult | null {
	const values = context.values;
	if (gesture.thumbIndex < 0 || gesture.thumbIndex >= values.length) return null;
	const sign = Math.sign(edges.high - edges.low) || 1;
	const inset = (gesture.insetSize ?? 0) / HALF;
	const low = edges.low + sign * inset;
	const high = edges.high - sign * inset;
	const span = high - low;
	const position = point - (gesture.grabOffset ?? 0);
	const fraction = span === 0 ? 0 : brnSliderClamp((position - low) / span, 0, 1);
	const { min, max, step } = context;
	const value = brnSliderClamp(brnSliderRoundToStep((max - min) * fraction + min, step, min), min, max);
	if (values.length < 2) {
		return { value: brnSliderIsArray(context.value) ? [value] : value, thumbIndex: gesture.thumbIndex, swapped: false };
	}
	return brnSliderCollision(context.collision, values, gesture.pressedValues, gesture.thumbIndex, value, {
		min,
		max,
		step,
		minSteps: context.minStepsBetweenValues,
	});
}

function closestThumb(
	thumbs: readonly BrnSliderThumbHit[],
	point: BrnPx,
	pressed: number | null,
	context: BrnSliderContext,
): number {
	if (pressed !== null && pressed < context.values.length) {
		let index = pressed;
		while (index > 0 && context.values[index - 1] === context.max) index -= 1;
		return index;
	}
	let closest = NONE;
	let distance = Infinity;
	for (const [index, thumb] of thumbs.entries()) {
		const next = Math.abs(point - thumb.midpoint);
		if (thumb.disabled || next > distance) continue;
		closest = index;
		distance = next;
	}
	return closest;
}

function insetOf(state: Live, index: number, context: BrnSliderContext): BrnPx | null {
	if (context.alignment === 'center') return null;
	return state.thumbs[index]?.size ?? null;
}

export function brnSliderPressed<Cause>(
	state: Live,
	event: Pressing<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	if (state.gesture.kind === 'pressed' || context.disabled || event.prevented) return brnSliderIgnored(state);
	if (event.button !== PRIMARY_BUTTON || event.pressedDisabledThumb) return brnSliderIgnored(state);
	const thumbIndex = closestThumb(event.thumbs, event.point, event.pressedThumb?.index ?? null, context);
	if (thumbIndex === NONE) return brnSliderIgnored(state);
	const gesture: Pressed = {
		kind: 'pressed',
		pointerId: event.pointerId,
		thumbIndex,
		grabOffset: event.pressedThumb?.offset ?? null,
		insetSize: insetOf(state, thumbIndex, context),
		pressedValues: context.values,
		moves: 0,
		applied: null,
		dragging: false,
	};
	const result = finger(gesture, context, event.point, event.edges);
	if (result === null) return brnSliderIgnored(state);
	const focus: BrnSliderCommand<Cause> =
		event.focusedThumb === result.thumbIndex
			? { type: 'prevent-default', cause: event.cause }
			: { type: 'focus-thumb', index: result.thumbIndex };
	const propose: readonly BrnSliderCommand<Cause>[] =
		gesture.grabOffset === null
			? [{ type: 'propose-change', cause: event.cause, origin: 'track-press', ...result }]
			: [];
	return {
		state: { ...state, gesture },
		commands: [focus, ...propose, { type: 'capture-pointer', pointerId: event.pointerId }],
		result: BRN_SLIDER_ACCEPTED,
	};
}

export function brnSliderReleased<Cause>(
	state: Live,
	cause: Cause,
	pointerId: number,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle' || gesture.pointerId !== pointerId) return brnSliderIgnored(state);
	const applied = gesture.applied;
	const complete = applied !== null && (typeof applied === 'number' || applied.length === context.values.length);
	const commit: readonly BrnSliderCommand<Cause>[] =
		applied !== null && complete ? [{ type: 'commit-change', value: applied, cause, origin: 'drag' }] : [];
	return {
		state: { ...state, active: null, gesture: BRN_SLIDER_IDLE },
		commands: [...commit, { type: 'release-pointer', pointerId }],
		result: BRN_SLIDER_ACCEPTED,
	};
}

export function brnSliderMoved<Cause>(
	state: Live,
	event: Moving<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle' || gesture.pointerId !== event.pointerId) return brnSliderIgnored(state);
	if (event.buttons === NO_BUTTONS || context.disabled) {
		return brnSliderReleased(state, event.cause, event.pointerId, context);
	}
	const moves = gesture.moves + 1;
	const result = finger(gesture, context, event.point, event.edges);
	if (result === null) {
		return {
			state: { ...state, gesture: { ...gesture, moves, applied: null } },
			commands: [],
			result: BRN_SLIDER_IGNORED,
		};
	}
	if (!brnSliderKeepsDistance(result.value, context.step, context.minStepsBetweenValues)) {
		return { state: { ...state, gesture: { ...gesture, moves } }, commands: [], result: BRN_SLIDER_IGNORED };
	}
	return {
		state: { ...state, gesture: { ...gesture, moves, dragging: gesture.dragging || moves > DRAG_THRESHOLD } },
		commands: [{ type: 'propose-change', cause: event.cause, origin: 'drag', ...result }],
		result: BRN_SLIDER_ACCEPTED,
	};
}

export function brnSliderPointerSettled<Cause>(
	state: Live,
	event: Extract<BrnSliderEvent<Cause>, { readonly type: 'change-settled' }>,
): BrnSliderStep<Cause> {
	const gesture = state.gesture;
	if (gesture.kind === 'idle' || !event.taken) return brnSliderIgnored(state);
	if (brnSliderValuesEqual(gesture.applied, event.value) && !event.swapped) return brnSliderIgnored(state);
	const next: Pressed = event.swapped
		? { ...gesture, applied: event.value, thumbIndex: event.thumbIndex }
		: { ...gesture, applied: event.value };
	const focus: readonly BrnSliderCommand<Cause>[] = event.swapped
		? [{ type: 'focus-thumb', index: event.thumbIndex }]
		: [];
	return { state: { ...state, gesture: next }, commands: focus, result: BRN_SLIDER_ACCEPTED };
}
