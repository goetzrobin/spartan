import type { BrnPx } from '@spartan-ng/brain/core';
import { brnSliderCollision, type BrnSliderCollisionResult } from './brn-slider-collision';
import type {
	BrnSliderContact,
	BrnSliderContext,
	BrnSliderEdges,
	BrnSliderGesture,
	BrnSliderGrab,
	BrnSliderPressInput,
	BrnSliderPressTarget,
	BrnSliderState,
	BrnSliderThumbEntry,
	BrnSliderThumbHit,
} from './brn-slider-model';
import { brnSliderLength } from './brn-slider-model';
import { brnSliderClamp, brnSliderIsArray, brnSliderKeepsDistance, brnSliderRoundToStep } from './brn-slider-numbers';
import { brnSliderHoldOf, brnSliderInSteps, brnSliderShifted, brnSliderSomeDisabled } from './brn-slider-range';

interface BrnSliderPlace {
	readonly point: BrnPx;
	readonly edges: BrnSliderEdges;
}

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;
type BrnSliderPressedThumb = Extract<BrnSliderPressTarget, { readonly kind: 'thumb' }>;
type Pressed = Extract<BrnSliderGesture, { readonly kind: 'pressed' }>;

const HALF = 2;
const NONE = -1;

function fractionAt(insetSize: BrnPx | null, point: number, edges: BrnSliderEdges): number {
	const sign = Math.sign(edges.high - edges.low) || 1;
	const inset = (insetSize ?? 0) / HALF;
	const low = edges.low + sign * inset;
	const high = edges.high - sign * inset;
	const span = high - low;
	return span === 0 ? 0 : (point - low) / span;
}

function rawValueAt(insetSize: BrnPx | null, at: BrnSliderPlace, context: BrnSliderContext): number {
	return context.min + (context.max - context.min) * fractionAt(insetSize, at.point, at.edges);
}

function finger(gesture: Pressed, context: BrnSliderContext, at: BrnSliderPlace): BrnSliderCollisionResult | null {
	const values = context.values;
	if (gesture.thumbIndex < 0 || gesture.thumbIndex >= values.length) return null;
	const { grab, insetSize, pressedValues, thumbIndex } = gesture;
	switch (grab.kind) {
		case 'range': {
			if (pressedValues.length !== values.length) return null;
			const value = brnSliderShifted(
				pressedValues,
				brnSliderInSteps(rawValueAt(insetSize, at, context) - grab.from, context),
				context,
			);
			return { value, thumbIndex, swapped: false };
		}
		case 'thumb': {
			return thumbValue(gesture, context, fractionAt(insetSize, at.point - (grab.offset ?? 0), at.edges));
		}
	}
}

function thumbValue(gesture: Pressed, context: BrnSliderContext, raw: number): BrnSliderCollisionResult {
	const values = context.values;
	const fraction = brnSliderClamp(raw, 0, 1);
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

function pressedThumb(target: BrnSliderPressTarget): BrnSliderPressedThumb | null {
	return target.kind === 'thumb' ? target : null;
}

function grabbedThumb(target: BrnSliderPressTarget, input: BrnSliderPressInput): BrnSliderPressedThumb | null {
	switch (input.kind) {
		case 'pointer':
		case 'touch-pending':
		case 'touch-tracked': {
			return pressedThumb(target);
		}
		case 'touch-started':
		case 'touch-dragged': {
			return null;
		}
	}
}

export interface BrnSliderStarted {
	readonly gesture: Pressed;
	readonly focusIndex: number;
	readonly proposal: BrnSliderCollisionResult | null;
}

export function brnSliderStarted(
	state: Live,
	contact: BrnSliderContact,
	input: BrnSliderPressInput,
	context: BrnSliderContext,
): BrnSliderStarted | null {
	const hold = context.disabled ? 'nothing' : brnSliderHoldOf(state.thumbs, contact, context);
	if (hold === 'nothing') return null;
	const on = hold === 'range' ? pressedThumb(contact.on) : grabbedThumb(contact.on, input);
	const thumbIndex = closestThumb(contact.thumbs, contact.point, on?.index ?? null, context);
	if (thumbIndex === NONE) return null;
	const insetSize = insetOf(state, thumbIndex, context);
	const grab: BrnSliderGrab =
		hold === 'range'
			? { kind: 'range', from: rawValueAt(insetSize, contact, context) }
			: { kind: 'thumb', offset: on?.offset ?? null };
	const gesture: Pressed = {
		kind: 'pressed',
		press: state.presses + 1,
		thumbIndex,
		grab,
		insetSize,
		pressedValues: context.values,
		applied: null,
		reason: 'track-press',
		input,
	};
	const result = finger(gesture, context, contact);
	if (result === null) return null;
	const proposal = hold === 'range' || on !== null ? null : result;
	return { gesture, focusIndex: result.thumbIndex, proposal };
}

export type BrnSliderDrag =
	| { readonly kind: 'disabled' }
	| { readonly kind: 'no-value' }
	| { readonly kind: 'held' }
	| { readonly kind: 'dragged'; readonly result: BrnSliderCollisionResult };

export function brnSliderDragOf(
	thumbs: readonly BrnSliderThumbEntry[],
	gesture: Pressed,
	at: BrnSliderPlace,
	context: BrnSliderContext,
): BrnSliderDrag {
	if (context.disabled) return { kind: 'disabled' };
	const result = finger(gesture, context, at);
	if (result === null) return { kind: 'no-value' };
	const free =
		gesture.grab.kind === 'range'
			? !brnSliderSomeDisabled(thumbs)
			: brnSliderKeepsDistance(result.value, context.step, context.minStepsBetweenValues);
	return free ? { kind: 'dragged', result } : { kind: 'held' };
}
