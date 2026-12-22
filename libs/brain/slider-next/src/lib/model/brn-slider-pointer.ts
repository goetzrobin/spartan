import type { BrnPx } from '@spartan-ng/brain/core';
import { brnSliderAsked } from './brn-slider-ask';
import { brnSliderCollision, type BrnSliderCollisionResult } from './brn-slider-collision';
import type {
	BrnSliderCommand,
	BrnSliderContact,
	BrnSliderContext,
	BrnSliderEdges,
	BrnSliderEvent,
	BrnSliderGesture,
	BrnSliderPressInput,
	BrnSliderState,
	BrnSliderStep,
	BrnSliderThumbHit,
} from './brn-slider-model';
import { BRN_SLIDER_IDLE, BRN_SLIDER_QUIET, brnSliderLength } from './brn-slider-model';
import { brnSliderClamp, brnSliderIsArray, brnSliderKeepsDistance, brnSliderRoundToStep } from './brn-slider-numbers';
import { brnSliderFingerOf, brnSliderPointerOf, brnSliderPressInputOf } from './brn-slider-press-input';
import { BRN_SLIDER_ACCEPTED, brnSliderIgnored } from './brn-slider-results';

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;
type Pressed = Extract<BrnSliderGesture, { readonly kind: 'pressed' }>;
type Pressing<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'control-pressed' }>;
type Moving<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'pointer-moved' }>;

const PRIMARY_BUTTON = 0;
const NO_BUTTONS = 0;
const HALF = 2;
const NONE = -1;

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
	return brnSliderLength(state.thumbs[index]?.size ?? null, context.orientation);
}

export interface BrnSliderStarted {
	readonly gesture: Pressed;
	readonly result: BrnSliderCollisionResult;
}

export function brnSliderStarted(
	state: Live,
	contact: BrnSliderContact,
	input: BrnSliderPressInput,
	context: BrnSliderContext,
): BrnSliderStarted | null {
	if (context.disabled || contact.pressedDisabledThumb) return null;
	const thumbIndex = closestThumb(contact.thumbs, contact.point, contact.pressedThumb?.index ?? null, context);
	if (thumbIndex === NONE) return null;
	const gesture: Pressed = {
		kind: 'pressed',
		press: state.presses + 1,
		thumbIndex,
		grabOffset: contact.pressedThumb?.offset ?? null,
		insetSize: insetOf(state, thumbIndex, context),
		pressedValues: context.values,
		applied: null,
		reason: 'track-press',
		input,
	};
	const result = finger(gesture, context, contact.point, contact.edges);
	return result === null ? null : { gesture, result };
}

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
	const { result } = started;
	const watched = watchedPress(state.gesture, event.pointerId);
	const gesture: Pressed = watched === null ? started.gesture : { ...started.gesture, press: watched };
	const watch: readonly BrnSliderCommand<Cause>[] =
		watched === null ? [{ type: 'watch-pointer', press: gesture.press }] : [];
	const focus: BrnSliderCommand<Cause> =
		event.focusedThumb === result.thumbIndex
			? { type: 'prevent-default', cause: event.cause }
			: { type: 'focus-thumb', index: result.thumbIndex, visible: false };
	const prior = brnSliderEnded(state, event.cause, context);
	const pressed: Live = { ...prior.state, presses: Math.max(state.presses, gesture.press), gesture };
	const asked =
		gesture.grabOffset === null
			? brnSliderAsked(pressed, { ...result, reason: 'track-press' }, event.cause, context)
			: { state: pressed, commands: [] };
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
	return brnSliderDragged(state, brnSliderDragOf(gesture, event, context), event.cause, context);
}

export type BrnSliderDrag =
	| { readonly kind: 'disabled' }
	| { readonly kind: 'no-value' }
	| { readonly kind: 'too-close' }
	| { readonly kind: 'dragged'; readonly result: BrnSliderCollisionResult };

export function brnSliderDragOf(
	gesture: Pressed,
	at: { readonly point: BrnPx; readonly edges: BrnSliderEdges },
	context: BrnSliderContext,
): BrnSliderDrag {
	if (context.disabled) return { kind: 'disabled' };
	const result = finger(gesture, context, at.point, at.edges);
	if (result === null) return { kind: 'no-value' };
	const apart = brnSliderKeepsDistance(result.value, context.step, context.minStepsBetweenValues);
	return apart ? { kind: 'dragged', result } : { kind: 'too-close' };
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
		case 'too-close': {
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
		? { ...applied, thumbIndex: event.thumbIndex, grabOffset: rendered ? gesture.grabOffset : null }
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
