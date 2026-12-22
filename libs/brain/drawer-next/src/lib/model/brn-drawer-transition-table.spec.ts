import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import type {
	BrnDrawerCommand,
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerLayout,
	BrnDrawerState,
	BrnDrawerSwipeBaseline,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import { brnDrawerSnapChangeReason, brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };
const otherMouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 2 };

const layout: BrnDrawerLayout = {
	popupHeight: brnPx(300),
	popupWidth: brnPx(200),
	viewportHeight: brnPx(400),
	rootFontSize: brnPx(16),
};

const plain: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

const snapping: BrnDrawerContext = { ...plain, snapPoints: [0.5, 1], defaultSnapPoint: 0.5 };

function pointer(y: number, time: number) {
	return { clientX: brnPx(0), clientY: brnPx(y), time: brnMs(time) };
}

function resting(context: BrnDrawerContext): BrnDrawerState {
	const initial = brnInitialDrawerState({ kind: 'unset' }, context);
	return nextBrnDrawerState(initial, { type: 'measured', layout }, context).state;
}

function pushedRight(state: BrnDrawerState): BrnDrawerState {
	const at = (x: number, time: number) => ({ clientX: brnPx(x), clientY: brnPx(0), time: brnMs(time) });
	return after(
		state,
		[
			{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: at(0, 10) },
			{ type: 'swipe-moved', source: mouse, pointer: at(0, 11) },
			{ type: 'swipe-moved', source: mouse, pointer: at(150, 1000) },
			{ type: 'swipe-released', source: mouse, time: brnMs(1010) },
		],
		{ ...snapping, swipeDirection: 'right' },
	);
}

function after(state: BrnDrawerState, events: readonly BrnDrawerEvent[], context: BrnDrawerContext): BrnDrawerState {
	return events.reduce((current, event) => nextBrnDrawerState(current, event, context).state, state);
}

type Row =
	| 'resting'
	| 'pressed'
	| 'pressed/from-press'
	| 'drifting'
	| 'swiping'
	| 'dismissing'
	| 'dismissing/kept'
	| 'awaiting-close'
	| 'awaiting-close/kept'
	| 'dismissed'
	| 'destroyed';

const rows: Record<Row, (context: BrnDrawerContext) => BrnDrawerState> = {
	resting,
	pressed: (context) =>
		after(
			resting(context),
			[{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) }],
			context,
		),
	'pressed/from-press': (context) =>
		after(
			resting(context),
			[{ type: 'swipe-pressed', baseline: 'press', source: mouse, pointer: pointer(0, 10) }],
			context,
		),
	drifting: (context) =>
		after(
			resting(context),
			[
				{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(0, 11) },
			],
			context,
		),
	swiping: (context) =>
		after(
			resting(context),
			[
				{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(0, 11) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(20, 30) },
			],
			context,
		),
	dismissing: (context) =>
		after(
			resting(context),
			[
				{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(0, 11) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(200, 200) },
				{ type: 'swipe-released', source: mouse, time: brnMs(210) },
			],
			context,
		),
	'dismissing/kept': (context) => pushedRight(resting(context)),
	'awaiting-close/kept': (context) =>
		after(pushedRight(resting(context)), [{ type: 'swipe-close-answered', answer: 'waiting' }], context),
	'awaiting-close': (context) =>
		after(
			resting(context),
			[
				{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(0, 11) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(200, 200) },
				{ type: 'swipe-released', source: mouse, time: brnMs(210) },
				{ type: 'swipe-close-answered', answer: 'waiting' },
			],
			context,
		),
	dismissed: (context) =>
		after(
			resting(context),
			[
				{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(0, 11) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(200, 200) },
				{ type: 'swipe-released', source: mouse, time: brnMs(210) },
				{ type: 'swipe-close-answered', answer: 'closing' },
			],
			context,
		),
	destroyed: (context) => after(resting(context), [{ type: 'destroyed' }], context),
};

type Column =
	| 'measured'
	| 'popup-unmounted'
	| 'snap-point-input'
	| 'snap-points-input'
	| 'snap-point-requested'
	| 'swipe-pressed'
	| 'swipe-moved'
	| 'swipe-moved-unpressed'
	| 'swipe-moved-unpressed/cross-axis'
	| 'swipe-moved/cross-axis'
	| 'swipe-moved/other-pointer'
	| 'swipe-moved-unpressed/other-pointer'
	| 'swipe-released'
	| 'swipe-pointer-cancelled'
	| 'swipe-released/other-pointer'
	| 'swipe-pointer-cancelled/other-pointer'
	| 'swipe-cancelled'
	| 'swipe-cancelled/other-pointer'
	| 'swipe-moved-other-button'
	| 'swipe-moved-other-button/other-pointer'
	| 'swipe-close-answered/closing'
	| 'swipe-close-answered/refused'
	| 'swipe-close-answered/waiting'
	| 'open-input-frame-ended/completed'
	| 'open-input-frame-ended/refused'
	| 'closed'
	| 'opened'
	| 'hidden'
	| 'nested-drawer-present'
	| 'nested-drawer-absent'
	| 'destroyed';

const columns: Record<Column, BrnDrawerEvent> = {
	measured: { type: 'measured', layout: { ...layout, popupHeight: brnPx(320) } },
	'popup-unmounted': { type: 'popup-unmounted' },
	'snap-point-input': { type: 'snap-point-input', input: { kind: 'set', value: 1 } },
	'snap-points-input': { type: 'snap-points-input' },
	'snap-point-requested': { type: 'snap-point-requested', value: 1 },
	'swipe-pressed': { type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(5, 40) },
	'swipe-moved': { type: 'swipe-moved', source: mouse, pointer: pointer(30, 50) },
	'swipe-moved-unpressed': { type: 'swipe-moved-unpressed', source: mouse, pointer: pointer(30, 50) },
	'swipe-moved-unpressed/cross-axis': {
		type: 'swipe-moved-unpressed',
		source: mouse,
		pointer: { clientX: brnPx(30), clientY: brnPx(1), time: brnMs(50) },
	},
	'swipe-moved/cross-axis': {
		type: 'swipe-moved',
		source: mouse,
		pointer: { clientX: brnPx(30), clientY: brnPx(1), time: brnMs(50) },
	},
	'swipe-moved/other-pointer': { type: 'swipe-moved', source: otherMouse, pointer: pointer(30, 50) },
	'swipe-moved-unpressed/other-pointer': {
		type: 'swipe-moved-unpressed',
		source: otherMouse,
		pointer: pointer(30, 50),
	},
	'swipe-released': { type: 'swipe-released', source: mouse, time: brnMs(2000) },
	'swipe-pointer-cancelled': { type: 'swipe-pointer-cancelled', source: mouse, time: brnMs(2000) },
	'swipe-released/other-pointer': { type: 'swipe-released', source: otherMouse, time: brnMs(2000) },
	'swipe-pointer-cancelled/other-pointer': { type: 'swipe-pointer-cancelled', source: otherMouse, time: brnMs(2000) },
	'swipe-cancelled': { type: 'swipe-cancelled', source: mouse },
	'swipe-cancelled/other-pointer': { type: 'swipe-cancelled', source: otherMouse },
	'swipe-moved-other-button': { type: 'swipe-moved-other-button', source: mouse },
	'swipe-moved-other-button/other-pointer': { type: 'swipe-moved-other-button', source: otherMouse },
	'swipe-close-answered/closing': { type: 'swipe-close-answered', answer: 'closing' },
	'swipe-close-answered/refused': { type: 'swipe-close-answered', answer: 'refused' },
	'swipe-close-answered/waiting': { type: 'swipe-close-answered', answer: 'waiting' },
	'open-input-frame-ended/completed': { type: 'open-input-frame-ended', outcome: 'completed' },
	'open-input-frame-ended/refused': { type: 'open-input-frame-ended', outcome: 'refused' },
	closed: { type: 'closed', reason: 'escape-key' },
	opened: { type: 'opened' },
	hidden: { type: 'hidden' },
	'nested-drawer-present': { type: 'nested-drawer-present' },
	'nested-drawer-absent': { type: 'nested-drawer-absent' },
	destroyed: { type: 'destroyed' },
};

const table: Record<Row, Record<Column, string>> = {
	resting: {
		measured: 'resting | ',
		'popup-unmounted': 'resting:popup-unmounted | ',
		'snap-point-input': 'resting | ',
		'snap-points-input': 'resting | ',
		'snap-point-requested': 'resting | emit-snap-point-change:none',
		'swipe-pressed': 'pressed | capture-pointer',
		'swipe-moved': 'resting | ',
		'swipe-moved-unpressed': 'resting | ',
		'swipe-moved-unpressed/cross-axis': 'resting | ',
		'swipe-moved/cross-axis': 'resting | ',
		'swipe-moved/other-pointer': 'resting | ',
		'swipe-moved-unpressed/other-pointer': 'resting | ',
		'swipe-released': 'resting | ',
		'swipe-pointer-cancelled': 'resting | ',
		'swipe-released/other-pointer': 'resting | ',
		'swipe-pointer-cancelled/other-pointer': 'resting | ',
		'swipe-cancelled': 'resting | ',
		'swipe-moved-other-button': 'resting | ',
		'swipe-cancelled/other-pointer': 'resting | ',
		'swipe-moved-other-button/other-pointer': 'resting | ',
		'swipe-close-answered/closing': 'resting | ',
		'swipe-close-answered/refused': 'resting | ',
		'swipe-close-answered/waiting': 'resting | ',
		'open-input-frame-ended/completed': 'resting | ',
		'open-input-frame-ended/refused': 'resting | ',
		closed: 'resting | emit-snap-point-change:escape-key unlisten-touch-moves',
		opened: 'resting | listen-touch-moves',
		hidden: 'resting | ',
		'nested-drawer-present': 'resting | ',
		'nested-drawer-absent': 'resting | ',
		destroyed: 'destroyed | unlisten-touch-moves',
	},
	pressed: {
		measured: 'pressed | ',
		'popup-unmounted': 'pressed:popup-unmounted | ',
		'snap-point-input': 'pressed | ',
		'snap-points-input': 'pressed | ',
		'snap-point-requested': 'pressed | emit-snap-point-change:none',
		'swipe-pressed': 'pressed | ',
		'swipe-moved': 'drifting | ',
		'swipe-moved-unpressed': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-moved-unpressed/cross-axis': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-moved/cross-axis': 'drifting | ',
		'swipe-moved/other-pointer': 'pressed | ',
		'swipe-moved-unpressed/other-pointer': 'pressed | ',
		'swipe-released': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-pointer-cancelled': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-released/other-pointer': 'pressed | ',
		'swipe-pointer-cancelled/other-pointer': 'pressed | ',
		'swipe-cancelled': 'resting | release-pointer',
		'swipe-moved-other-button': 'resting | release-pointer',
		'swipe-cancelled/other-pointer': 'pressed | ',
		'swipe-moved-other-button/other-pointer': 'pressed | ',
		'swipe-close-answered/closing': 'pressed | ',
		'swipe-close-answered/refused': 'pressed | ',
		'swipe-close-answered/waiting': 'pressed | ',
		'open-input-frame-ended/completed': 'pressed | ',
		'open-input-frame-ended/refused': 'pressed | ',
		closed: 'resting | release-pointer emit-snap-point-change:escape-key unlisten-touch-moves',
		opened: 'pressed | listen-touch-moves',
		hidden: 'pressed | ',
		'nested-drawer-present': 'pressed | ',
		'nested-drawer-absent': 'pressed | ',
		destroyed: 'destroyed | release-pointer unlisten-touch-moves',
	},
	'pressed/from-press': {
		measured: 'pressed | ',
		'popup-unmounted': 'pressed:popup-unmounted | ',
		'snap-point-input': 'pressed | ',
		'snap-points-input': 'pressed | ',
		'snap-point-requested': 'pressed | emit-snap-point-change:none',
		'swipe-pressed': 'pressed | ',
		'swipe-moved': 'swiping | ',
		'swipe-moved-unpressed': 'dismissing | release-pointer emit-snap-point-change:swipe request-swipe-close',
		'swipe-moved-unpressed/cross-axis': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-moved/cross-axis': 'drifting | ',
		'swipe-moved/other-pointer': 'pressed | ',
		'swipe-moved-unpressed/other-pointer': 'pressed | ',
		'swipe-released': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-pointer-cancelled': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-released/other-pointer': 'pressed | ',
		'swipe-pointer-cancelled/other-pointer': 'pressed | ',
		'swipe-cancelled': 'resting | release-pointer',
		'swipe-moved-other-button': 'resting | release-pointer',
		'swipe-cancelled/other-pointer': 'pressed | ',
		'swipe-moved-other-button/other-pointer': 'pressed | ',
		'swipe-close-answered/closing': 'pressed | ',
		'swipe-close-answered/refused': 'pressed | ',
		'swipe-close-answered/waiting': 'pressed | ',
		'open-input-frame-ended/completed': 'pressed | ',
		'open-input-frame-ended/refused': 'pressed | ',
		closed: 'resting | release-pointer emit-snap-point-change:escape-key unlisten-touch-moves',
		opened: 'pressed | listen-touch-moves',
		hidden: 'pressed | ',
		'nested-drawer-present': 'pressed | ',
		'nested-drawer-absent': 'pressed | ',
		destroyed: 'destroyed | release-pointer unlisten-touch-moves',
	},
	drifting: {
		measured: 'drifting | ',
		'popup-unmounted': 'drifting:popup-unmounted | ',
		'snap-point-input': 'drifting | ',
		'snap-points-input': 'drifting | ',
		'snap-point-requested': 'drifting | emit-snap-point-change:none',
		'swipe-pressed': 'drifting | ',
		'swipe-moved': 'swiping | ',
		'swipe-moved-unpressed': 'dismissing | release-pointer emit-snap-point-change:swipe request-swipe-close',
		'swipe-moved-unpressed/cross-axis': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-moved/cross-axis': 'drifting | ',
		'swipe-moved/other-pointer': 'drifting | ',
		'swipe-moved-unpressed/other-pointer': 'drifting | ',
		'swipe-released': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-pointer-cancelled': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-released/other-pointer': 'drifting | ',
		'swipe-pointer-cancelled/other-pointer': 'drifting | ',
		'swipe-cancelled': 'resting | release-pointer',
		'swipe-moved-other-button': 'resting | release-pointer',
		'swipe-cancelled/other-pointer': 'drifting | ',
		'swipe-moved-other-button/other-pointer': 'drifting | ',
		'swipe-close-answered/closing': 'drifting | ',
		'swipe-close-answered/refused': 'drifting | ',
		'swipe-close-answered/waiting': 'drifting | ',
		'open-input-frame-ended/completed': 'drifting | ',
		'open-input-frame-ended/refused': 'drifting | ',
		closed: 'resting | release-pointer emit-snap-point-change:escape-key unlisten-touch-moves',
		opened: 'drifting | listen-touch-moves',
		hidden: 'drifting | ',
		'nested-drawer-present': 'drifting | ',
		'nested-drawer-absent': 'drifting | ',
		destroyed: 'destroyed | release-pointer unlisten-touch-moves',
	},
	swiping: {
		measured: 'swiping | ',
		'popup-unmounted': 'swiping:popup-unmounted | ',
		'snap-point-input': 'swiping | ',
		'snap-points-input': 'swiping | ',
		'snap-point-requested': 'swiping | emit-snap-point-change:none',
		'swipe-pressed': 'swiping | ',
		'swipe-moved': 'swiping | ',
		'swipe-moved-unpressed': 'dismissing | release-pointer emit-snap-point-change:swipe request-swipe-close',
		'swipe-moved-unpressed/cross-axis': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-moved/cross-axis': 'swiping | ',
		'swipe-moved/other-pointer': 'swiping | ',
		'swipe-moved-unpressed/other-pointer': 'swiping | ',
		'swipe-released': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-pointer-cancelled': 'resting | release-pointer emit-snap-point-change:swipe',
		'swipe-released/other-pointer': 'swiping | ',
		'swipe-pointer-cancelled/other-pointer': 'swiping | ',
		'swipe-cancelled': 'resting | release-pointer',
		'swipe-moved-other-button': 'resting | release-pointer',
		'swipe-cancelled/other-pointer': 'swiping | ',
		'swipe-moved-other-button/other-pointer': 'swiping | ',
		'swipe-close-answered/closing': 'swiping | ',
		'swipe-close-answered/refused': 'swiping | ',
		'swipe-close-answered/waiting': 'swiping | ',
		'open-input-frame-ended/completed': 'swiping | ',
		'open-input-frame-ended/refused': 'swiping | ',
		closed: 'resting | release-pointer emit-snap-point-change:escape-key unlisten-touch-moves',
		opened: 'swiping | listen-touch-moves',
		hidden: 'swiping | ',
		'nested-drawer-present': 'swiping | ',
		'nested-drawer-absent': 'swiping | ',
		destroyed: 'destroyed | release-pointer unlisten-touch-moves',
	},
	dismissing: {
		measured: 'dismissing | ',
		'popup-unmounted': 'dismissing:popup-unmounted | ',
		'snap-point-input': 'dismissing | ',
		'snap-points-input': 'dismissing | ',
		'snap-point-requested': 'dismissing | ',
		'swipe-pressed': 'dismissing | ',
		'swipe-moved': 'dismissing | ',
		'swipe-moved-unpressed': 'dismissing | ',
		'swipe-moved-unpressed/cross-axis': 'dismissing | ',
		'swipe-moved/cross-axis': 'dismissing | ',
		'swipe-moved/other-pointer': 'dismissing | ',
		'swipe-moved-unpressed/other-pointer': 'dismissing | ',
		'swipe-released': 'dismissing | ',
		'swipe-pointer-cancelled': 'dismissing | ',
		'swipe-released/other-pointer': 'dismissing | ',
		'swipe-pointer-cancelled/other-pointer': 'dismissing | ',
		'swipe-cancelled': 'dismissing | ',
		'swipe-moved-other-button': 'dismissing | ',
		'swipe-cancelled/other-pointer': 'dismissing | ',
		'swipe-moved-other-button/other-pointer': 'dismissing | ',
		'swipe-close-answered/closing': 'dismissed | emit-snap-point-change:swipe',
		'swipe-close-answered/refused': 'resting | emit-snap-point-change:swipe',
		'swipe-close-answered/waiting': 'awaiting-close | wait-open-input-frame',
		'open-input-frame-ended/completed': 'dismissing | ',
		'open-input-frame-ended/refused': 'dismissing | ',
		closed: 'dismissed | emit-snap-point-change:escape-key unlisten-touch-moves',
		opened: 'dismissing | listen-touch-moves',
		hidden: 'dismissing | ',
		'nested-drawer-present': 'dismissing | ',
		'nested-drawer-absent': 'dismissing | ',
		destroyed: 'destroyed | unlisten-touch-moves',
	},
	'dismissing/kept': {
		measured: 'dismissing | ',
		'popup-unmounted': 'dismissing:popup-unmounted | ',
		'snap-point-input': 'dismissing | ',
		'snap-points-input': 'dismissing | ',
		'snap-point-requested': 'dismissing | ',
		'swipe-pressed': 'dismissing | ',
		'swipe-moved': 'dismissing | ',
		'swipe-moved-unpressed': 'dismissing | ',
		'swipe-moved-unpressed/cross-axis': 'dismissing | ',
		'swipe-moved/cross-axis': 'dismissing | ',
		'swipe-moved/other-pointer': 'dismissing | ',
		'swipe-moved-unpressed/other-pointer': 'dismissing | ',
		'swipe-released': 'dismissing | ',
		'swipe-pointer-cancelled': 'dismissing | ',
		'swipe-released/other-pointer': 'dismissing | ',
		'swipe-pointer-cancelled/other-pointer': 'dismissing | ',
		'swipe-cancelled': 'dismissing | ',
		'swipe-moved-other-button': 'dismissing | ',
		'swipe-cancelled/other-pointer': 'dismissing | ',
		'swipe-moved-other-button/other-pointer': 'dismissing | ',
		'swipe-close-answered/closing': 'dismissed | emit-snap-point-change:swipe',
		'swipe-close-answered/refused': 'resting | ',
		'swipe-close-answered/waiting': 'awaiting-close | wait-open-input-frame',
		'open-input-frame-ended/completed': 'dismissing | ',
		'open-input-frame-ended/refused': 'dismissing | ',
		closed: 'dismissed | emit-snap-point-change:escape-key unlisten-touch-moves',
		opened: 'dismissing | listen-touch-moves',
		hidden: 'dismissing | ',
		'nested-drawer-present': 'dismissing | ',
		'nested-drawer-absent': 'dismissing | ',
		destroyed: 'destroyed | unlisten-touch-moves',
	},
	'awaiting-close': {
		measured: 'awaiting-close | ',
		'popup-unmounted': 'awaiting-close:popup-unmounted | ',
		'snap-point-input': 'awaiting-close | ',
		'snap-points-input': 'awaiting-close | ',
		'snap-point-requested': 'resting | cancel-open-input-frame emit-snap-point-change:none',
		'swipe-pressed': 'pressed | cancel-open-input-frame emit-snap-point-change:swipe capture-pointer',
		'swipe-moved': 'awaiting-close | ',
		'swipe-moved-unpressed': 'awaiting-close | ',
		'swipe-moved-unpressed/cross-axis': 'awaiting-close | ',
		'swipe-moved/cross-axis': 'awaiting-close | ',
		'swipe-moved/other-pointer': 'awaiting-close | ',
		'swipe-moved-unpressed/other-pointer': 'awaiting-close | ',
		'swipe-released': 'awaiting-close | ',
		'swipe-pointer-cancelled': 'awaiting-close | ',
		'swipe-released/other-pointer': 'awaiting-close | ',
		'swipe-pointer-cancelled/other-pointer': 'awaiting-close | ',
		'swipe-cancelled': 'awaiting-close | ',
		'swipe-moved-other-button': 'awaiting-close | ',
		'swipe-cancelled/other-pointer': 'awaiting-close | ',
		'swipe-moved-other-button/other-pointer': 'awaiting-close | ',
		'swipe-close-answered/closing': 'awaiting-close | ',
		'swipe-close-answered/refused': 'awaiting-close | ',
		'swipe-close-answered/waiting': 'awaiting-close | ',
		'open-input-frame-ended/completed': 'resting | emit-snap-point-change:swipe',
		'open-input-frame-ended/refused': 'resting | emit-snap-point-change:swipe',
		closed: 'dismissed | cancel-open-input-frame emit-snap-point-change:escape-key unlisten-touch-moves',
		opened: 'resting | cancel-open-input-frame emit-snap-point-change:swipe listen-touch-moves',
		hidden: 'resting | cancel-open-input-frame emit-snap-point-change:swipe',
		'nested-drawer-present': 'awaiting-close | ',
		'nested-drawer-absent': 'awaiting-close | ',
		destroyed: 'destroyed | cancel-open-input-frame unlisten-touch-moves',
	},
	'awaiting-close/kept': {
		measured: 'awaiting-close | ',
		'popup-unmounted': 'awaiting-close:popup-unmounted | ',
		'snap-point-input': 'awaiting-close | ',
		'snap-points-input': 'awaiting-close | ',
		'snap-point-requested': 'resting | cancel-open-input-frame emit-snap-point-change:none',
		'swipe-pressed': 'pressed | cancel-open-input-frame capture-pointer',
		'swipe-moved': 'awaiting-close | ',
		'swipe-moved-unpressed': 'awaiting-close | ',
		'swipe-moved-unpressed/cross-axis': 'awaiting-close | ',
		'swipe-moved/cross-axis': 'awaiting-close | ',
		'swipe-moved/other-pointer': 'awaiting-close | ',
		'swipe-moved-unpressed/other-pointer': 'awaiting-close | ',
		'swipe-released': 'awaiting-close | ',
		'swipe-pointer-cancelled': 'awaiting-close | ',
		'swipe-released/other-pointer': 'awaiting-close | ',
		'swipe-pointer-cancelled/other-pointer': 'awaiting-close | ',
		'swipe-cancelled': 'awaiting-close | ',
		'swipe-moved-other-button': 'awaiting-close | ',
		'swipe-cancelled/other-pointer': 'awaiting-close | ',
		'swipe-moved-other-button/other-pointer': 'awaiting-close | ',
		'swipe-close-answered/closing': 'awaiting-close | ',
		'swipe-close-answered/refused': 'awaiting-close | ',
		'swipe-close-answered/waiting': 'awaiting-close | ',
		'open-input-frame-ended/completed': 'resting | ',
		'open-input-frame-ended/refused': 'resting | ',
		closed: 'dismissed | cancel-open-input-frame emit-snap-point-change:escape-key unlisten-touch-moves',
		opened: 'resting | cancel-open-input-frame listen-touch-moves',
		hidden: 'resting | cancel-open-input-frame',
		'nested-drawer-present': 'awaiting-close | ',
		'nested-drawer-absent': 'awaiting-close | ',
		destroyed: 'destroyed | cancel-open-input-frame unlisten-touch-moves',
	},
	dismissed: {
		measured: 'dismissed | ',
		'popup-unmounted': 'dismissed:popup-unmounted | ',
		'snap-point-input': 'dismissed | ',
		'snap-points-input': 'dismissed | ',
		'snap-point-requested': 'dismissed | emit-snap-point-change:none',
		'swipe-pressed': 'dismissed | ',
		'swipe-moved': 'dismissed | ',
		'swipe-moved-unpressed': 'dismissed | ',
		'swipe-moved-unpressed/cross-axis': 'dismissed | ',
		'swipe-moved/cross-axis': 'dismissed | ',
		'swipe-moved/other-pointer': 'dismissed | ',
		'swipe-moved-unpressed/other-pointer': 'dismissed | ',
		'swipe-released': 'dismissed | ',
		'swipe-pointer-cancelled': 'dismissed | ',
		'swipe-released/other-pointer': 'dismissed | ',
		'swipe-pointer-cancelled/other-pointer': 'dismissed | ',
		'swipe-cancelled': 'dismissed | ',
		'swipe-moved-other-button': 'dismissed | ',
		'swipe-cancelled/other-pointer': 'dismissed | ',
		'swipe-moved-other-button/other-pointer': 'dismissed | ',
		'swipe-close-answered/closing': 'dismissed | ',
		'swipe-close-answered/refused': 'dismissed | ',
		'swipe-close-answered/waiting': 'dismissed | ',
		'open-input-frame-ended/completed': 'dismissed | ',
		'open-input-frame-ended/refused': 'dismissed | ',
		closed: 'dismissed | unlisten-touch-moves',
		opened: 'resting | listen-touch-moves',
		hidden: 'resting | ',
		'nested-drawer-present': 'dismissed | ',
		'nested-drawer-absent': 'dismissed | ',
		destroyed: 'destroyed | unlisten-touch-moves',
	},
	destroyed: {
		measured: 'destroyed | ',
		'popup-unmounted': 'destroyed | ',
		'snap-point-input': 'destroyed | ',
		'snap-points-input': 'destroyed | ',
		'snap-point-requested': 'destroyed | ',
		'swipe-pressed': 'destroyed | ',
		'swipe-moved': 'destroyed | ',
		'swipe-moved-unpressed': 'destroyed | ',
		'swipe-moved-unpressed/cross-axis': 'destroyed | ',
		'swipe-moved/cross-axis': 'destroyed | ',
		'swipe-moved/other-pointer': 'destroyed | ',
		'swipe-moved-unpressed/other-pointer': 'destroyed | ',
		'swipe-released': 'destroyed | ',
		'swipe-pointer-cancelled': 'destroyed | ',
		'swipe-released/other-pointer': 'destroyed | ',
		'swipe-pointer-cancelled/other-pointer': 'destroyed | ',
		'swipe-cancelled': 'destroyed | ',
		'swipe-moved-other-button': 'destroyed | ',
		'swipe-cancelled/other-pointer': 'destroyed | ',
		'swipe-moved-other-button/other-pointer': 'destroyed | ',
		'swipe-close-answered/closing': 'destroyed | ',
		'swipe-close-answered/refused': 'destroyed | ',
		'swipe-close-answered/waiting': 'destroyed | ',
		'open-input-frame-ended/completed': 'destroyed | ',
		'open-input-frame-ended/refused': 'destroyed | ',
		closed: 'destroyed | ',
		opened: 'destroyed | ',
		hidden: 'destroyed | ',
		'nested-drawer-present': 'destroyed | ',
		'nested-drawer-absent': 'destroyed | ',
		destroyed: 'destroyed | ',
	},
};

function describeCommand(command: BrnDrawerCommand): string {
	return command.type === 'emit-snap-point-change'
		? `${command.type}:${brnDrawerSnapChangeReason(command.change)}`
		: command.type;
}

function describeState(state: BrnDrawerState): string {
	return state.kind !== 'destroyed' && state.popup === 'unmounted' ? `${state.kind}:popup-unmounted` : state.kind;
}

function outcome(row: Row, column: Column): string {
	const step = nextBrnDrawerState(rows[row](snapping), columns[column], snapping);
	return `${describeState(step.state)} | ${step.commands.map(describeCommand).join(' ')}`;
}

describe('BrnDrawer transition table', () => {
	const pairs = (Object.keys(table) as Row[]).flatMap((row) =>
		(Object.keys(columns) as Column[]).map((column) => [row, column] as const),
	);

	it.each(pairs)('%s + %s has the decided outcome', (row, column) => {
		expect(outcome(row, column)).toBe(table[row][column]);
	});

	it('lists every event type as a column', () => {
		const types = new Set(Object.values(columns).map((event) => event.type));
		expect([...types].sort()).toEqual(
			[
				'closed',
				'destroyed',
				'hidden',
				'measured',
				'nested-drawer-absent',
				'nested-drawer-present',
				'open-input-frame-ended',
				'opened',
				'popup-unmounted',
				'snap-point-input',
				'snap-point-requested',
				'snap-points-input',
				'swipe-cancelled',
				'swipe-close-answered',
				'swipe-moved',
				'swipe-moved-other-button',
				'swipe-moved-unpressed',
				'swipe-pressed',
				'swipe-released',
				'swipe-pointer-cancelled',
			].sort(),
		);
	});

	it('keeps a cross-axis drag in the gesture without giving it to the drawer, with and without snap points', () => {
		const crossAxis = columns['swipe-moved/cross-axis'];
		const steps = [snapping, plain].map((context) => nextBrnDrawerState(rows.drifting(context), crossAxis, context));
		expect(steps.map((step) => [step.state.kind, step.commands])).toEqual([
			['drifting', []],
			['drifting', []],
		]);
	});

	it('takes the origin and the start time of a drag from its first move, or from the press when it is told to', () => {
		const dragged = (baseline: BrnDrawerSwipeBaseline) =>
			after(
				resting(plain),
				[
					{ type: 'swipe-pressed', baseline, source: mouse, pointer: pointer(0, 10) },
					{ type: 'swipe-moved', source: mouse, pointer: pointer(25, 30) },
					{ type: 'swipe-moved', source: mouse, pointer: pointer(65, 50) },
				],
				plain,
			);
		expect([dragged('first-move'), dragged('press')]).toMatchObject([
			{ kind: 'swiping', origin: { x: 0, y: 25 }, startTime: 30, offset: { x: 0, y: 40 } },
			{ kind: 'swiping', origin: { x: 0, y: 0 }, startTime: 10, offset: { x: 0, y: 65 } },
		]);
	});

	it('lists every state kind as a row', () => {
		const kinds = new Set((Object.keys(rows) as Row[]).map((row) => rows[row](snapping).kind));
		expect([...kinds].sort()).toEqual([
			'awaiting-close',
			'destroyed',
			'dismissed',
			'dismissing',
			'drifting',
			'pressed',
			'resting',
			'swiping',
		]);
	});
});
