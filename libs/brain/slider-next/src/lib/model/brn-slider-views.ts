import type { BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';
import {
	brnSliderLength,
	type BrnSliderGesture,
	type BrnSliderSize,
	type BrnSliderState,
	type BrnSliderThumbAlignment,
	type BrnSliderThumbEntry,
} from './brn-slider-model';
import { brnSliderPercent, type BrnSliderNumericValue } from './brn-slider-numbers';

export type BrnSliderStyle = Readonly<Record<string, string | null>>;

export interface BrnSliderLayout {
	readonly values: readonly number[];
	readonly min: number;
	readonly max: number;
	readonly orientation: BrnOrientation;
	readonly direction: BrnTextDirection;
	readonly alignment: BrnSliderThumbAlignment;
	readonly thumbs: readonly BrnSliderThumbEntry[];
	readonly controlSize: BrnSliderSize | null;
}

const HUNDRED = 100;
const HALF = 2;
const ACTIVE_RANGE_LAYER = '2';
const ACTIVE_LAYER = '1';

export const BRN_SLIDER_HIDDEN_STYLE: BrnSliderStyle = {
	position: 'absolute',
	'clip-path': 'inset(50%)',
	overflow: 'hidden',
	'white-space': 'nowrap',
	border: '0',
	padding: '0',
	width: '1px',
	height: '1px',
	margin: '-1px',
};

export function brnSliderPosition(layout: BrnSliderLayout, index: number): number | null {
	const value = layout.values[index];
	if (value === undefined) return null;
	const percent = brnSliderPercent(value, layout.min, layout.max);
	if (!Number.isFinite(percent)) return null;
	if (layout.alignment === 'center') return percent;
	const size = brnSliderLength(layout.thumbs[index]?.size ?? null, layout.orientation);
	const control = brnSliderLength(layout.controlSize, layout.orientation);
	if (size === null || control === null || control === 0) return null;
	const position = ((size / HALF + ((control - size) * percent) / HUNDRED) / control) * HUNDRED;
	return Number.isFinite(position) ? position : null;
}

function layerOf(index: number, active: number | null, lastUsed: number | null, range: boolean): string | null {
	if (active === index) return range ? ACTIVE_RANGE_LAYER : ACTIVE_LAYER;
	if (range && lastUsed === index) return ACTIVE_LAYER;
	return null;
}

export function brnSliderThumbStyle(
	layout: BrnSliderLayout,
	index: number,
	active: number | null,
	lastUsed: number | null,
): BrnSliderStyle {
	const position = brnSliderPosition(layout, index);
	const inset = layout.alignment !== 'center';
	if (position === null && !inset) return BRN_SLIDER_HIDDEN_STYLE;
	const vertical = layout.orientation === 'vertical';
	const rtl = layout.direction === 'rtl';
	const start = `${position ?? 0}%`;
	const range = layout.values.length > 1;
	return {
		position: 'absolute',
		[vertical ? 'bottom' : 'inset-inline-start']: inset ? 'var(--position)' : start,
		[vertical ? 'left' : 'top']: '50%',
		translate: `${(vertical || !rtl ? -1 : 1) * 50}% ${(vertical ? 1 : -1) * 50}%`,
		'z-index': layerOf(index, active, lastUsed, range),
		'--position': inset ? start : null,
		visibility: inset && position === null ? 'hidden' : null,
	};
}

function offsetOf(range: boolean, inset: boolean, start: string): string {
	if (!range) return '0';
	return inset ? 'var(--start-position)' : start;
}

function lengthOf(range: boolean, inset: boolean, start: string, size: string): string {
	if (range) return inset ? 'var(--relative-size)' : size;
	return inset ? 'var(--start-position)' : start;
}

export function brnSliderIndicatorStyle(layout: BrnSliderLayout): BrnSliderStyle {
	const vertical = layout.orientation === 'vertical';
	const inset = layout.alignment !== 'center';
	const range = layout.values.length > 1;
	const last = layout.values.length - 1;
	const start = brnSliderPosition(layout, 0);
	const end = brnSliderPosition(layout, last);
	const hidden = inset && (start === null || (range && end === null));
	const startValue = `${start ?? 0}%`;
	const sizeValue = `${(end ?? 0) - (start ?? 0)}%`;
	return {
		visibility: hidden ? 'hidden' : null,
		position: vertical ? 'absolute' : 'relative',
		[vertical ? 'width' : 'height']: 'inherit',
		'--start-position': inset ? startValue : null,
		'--relative-size': inset && range ? sizeValue : null,
		[vertical ? 'bottom' : 'inset-inline-start']: offsetOf(range, inset, startValue),
		[vertical ? 'height' : 'width']: lengthOf(range, inset, startValue, sizeValue),
	};
}

export function brnSliderDragging(gesture: BrnSliderGesture): boolean {
	return gesture.kind === 'pressed' && gesture.input.kind !== 'touch-started';
}

export function brnSliderPressedBy(state: BrnSliderState, pointerId: number): boolean {
	return state.kind === 'live' && state.gesture.kind === 'pressed' && state.gesture.pointerId === pointerId;
}

export function brnSliderTouchedBy(state: BrnSliderState, identifier: number): boolean {
	if (state.kind !== 'live' || state.gesture.kind !== 'pressed') return false;
	const input = state.gesture.input;
	switch (input.kind) {
		case 'pointer':
		case 'touch-pending': {
			return false;
		}
		case 'touch-tracked':
		case 'touch-started':
		case 'touch-dragged': {
			return input.identifier === identifier;
		}
	}
}

export function brnSliderDefaultValueText(
	values: readonly number[],
	index: number,
	formatted: string,
	formatGiven: boolean,
): string | null {
	if (index < 0 || values[index] === undefined) return null;
	if (values.length === 2) return `${formatted} ${index === 0 ? 'start' : 'end'} range`;
	return formatGiven ? formatted : null;
}

export function brnSliderMark(present: boolean): '' | null {
	return present ? '' : null;
}

export interface BrnSliderMarkFacts {
	readonly orientation: BrnOrientation;
	readonly disabled: boolean;
	readonly dragging: boolean;
	readonly touched: boolean;
	readonly dirty: boolean;
	readonly filled: boolean;
	readonly focused: boolean;
	readonly valid: boolean;
	readonly invalid: boolean;
}

export function brnSliderMarksOf(facts: BrnSliderMarkFacts) {
	return {
		orientation: facts.orientation,
		disabled: brnSliderMark(facts.disabled),
		dragging: brnSliderMark(facts.dragging),
		touched: brnSliderMark(facts.touched),
		dirty: brnSliderMark(facts.dirty),
		filled: brnSliderMark(facts.filled),
		focused: brnSliderMark(facts.focused),
		valid: brnSliderMark(facts.valid),
		invalid: brnSliderMark(facts.invalid),
	} as const;
}

export function brnSliderFormValue(
	value: BrnSliderNumericValue | null,
	values: readonly number[],
): BrnSliderNumericValue | null {
	return value !== null && typeof value !== 'number' ? values : (values[0] ?? null);
}

export function brnSliderLayoutOf(
	state: BrnSliderState,
	settings: Omit<BrnSliderLayout, 'thumbs' | 'controlSize'>,
): BrnSliderLayout {
	return {
		...settings,
		thumbs: state.kind === 'live' ? state.thumbs : [],
		controlSize: state.kind === 'live' ? state.controlSize : null,
	};
}

export function brnSliderInputIds(
	state: BrnSliderState,
	valueCount: number,
	controlId: string,
	suffix: string,
): readonly string[] {
	const thumbs = state.kind === 'live' ? state.thumbs : [];
	if (thumbs.length <= 1 && valueCount <= 1) return [controlId];
	return thumbs.map((thumb) => `${thumb.id}${suffix}`);
}
