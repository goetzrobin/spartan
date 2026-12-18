import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnSliderContext, BrnSliderEvent, BrnSliderState } from './brn-slider-model';

const px = (value: number) => value as BrnPx;

export const BRN_SLIDER_TABLE_CONTEXT: BrnSliderContext = {
	value: [20, 60],
	values: [20, 60],
	min: 0,
	max: 100,
	step: 1,
	largeStep: 10,
	minStepsBetweenValues: 0,
	collision: 'push',
	alignment: 'center',
	direction: 'ltr',
	disabled: false,
};

const thumbs = [
	{ id: 'a', size: px(10) },
	{ id: 'b', size: px(10) },
];

export const BRN_SLIDER_TABLE_STARTS = {
	live: {
		kind: 'live',
		thumbs,
		controlSize: px(100),
		labelled: false,
		active: null,
		lastUsed: null,
		gesture: { kind: 'idle' },
	},
	'live/pressed': {
		kind: 'live',
		thumbs,
		controlSize: px(100),
		labelled: true,
		active: 0,
		lastUsed: 0,
		gesture: {
			kind: 'pressed',
			pointerId: 1,
			thumbIndex: 0,
			grabOffset: null,
			insetSize: null,
			pressedValues: [20, 60],
			moves: 0,
			applied: [30, 60],
			reason: 'drag',
			dragging: false,
		},
	},
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnSliderState>;

const edges = { low: px(0), high: px(100) };

export const BRN_SLIDER_TABLE_COLUMNS = {
	'thumb-registered': { type: 'thumb-registered', id: 'c', position: 1 },
	'thumb-unregistered': { type: 'thumb-unregistered', id: 'b' },
	'label-registered': { type: 'label-registered' },
	'label-unregistered': { type: 'label-unregistered' },
	'label-clicked': { type: 'label-clicked' },
	'thumb-resized': { type: 'thumb-resized', id: 'a', size: px(12) },
	'control-resized': { type: 'control-resized', size: px(120) },
	'control-pressed': {
		type: 'control-pressed',
		cause: 'down',
		pointerId: 2,
		button: 0,
		prevented: false,
		point: px(50),
		edges,
		thumbs: [
			{ midpoint: px(20), disabled: false },
			{ midpoint: px(60), disabled: false },
		],
		pressedThumb: null,
		pressedDisabledThumb: false,
		focusedThumb: null,
	},
	'pointer-moved': { type: 'pointer-moved', cause: 'move', pointerId: 1, buttons: 1, point: px(40), edges },
	'pointer-released': { type: 'pointer-released', cause: 'up', pointerId: 1 },
	'pointer-cancelled': { type: 'pointer-cancelled', cause: 'cancel', pointerId: 1 },
	'thumb-key-pressed': {
		type: 'thumb-key-pressed',
		cause: 'key',
		index: 1,
		key: 'ArrowLeft',
		shift: false,
		prevented: false,
		focusVisible: true,
	},
	'thumb-key-pressed/pointer-focus': {
		type: 'thumb-key-pressed',
		cause: 'key',
		index: 0,
		key: 'End',
		shift: false,
		prevented: false,
		focusVisible: false,
	},
	'thumb-input-changed': { type: 'thumb-input-changed', cause: 'input', index: 0, value: 25 },
	'thumb-disabled-changed': { type: 'thumb-disabled-changed', index: 0, disabled: true },
	'thumb-focused': { type: 'thumb-focused', index: 1 },
	'thumb-blurred': { type: 'thumb-blurred', index: 0 },
	'change-settled': {
		type: 'change-settled',
		cause: 'move',
		taken: true,
		value: [40, 60],
		origin: 'drag',
		thumbIndex: 0,
		swapped: false,
	},
	destroyed: { type: 'destroyed' },
} satisfies Record<string, BrnSliderEvent<string>>;
