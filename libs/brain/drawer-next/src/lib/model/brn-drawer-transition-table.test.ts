import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import type {
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerLayout,
	BrnDrawerState,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

export const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };
export const finger: BrnDrawerSwipeSource = { kind: 'touch', touchId: 1 };
export const otherMouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 2 };

export const layout: BrnDrawerLayout = {
	popupHeight: brnPx(300),
	popupWidth: brnPx(200),
	viewportHeight: brnPx(400),
	rootFontSize: brnPx(16),
};

export const plain: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

export const snapping: BrnDrawerContext = { ...plain, snapPoints: [0.5, 1], defaultSnapPoint: 0.5 };

export function pointer(y: number, time: number) {
	return { clientX: brnPx(0), clientY: brnPx(y), time: brnMs(time) };
}

export function resting(context: BrnDrawerContext): BrnDrawerState {
	const initial = brnInitialDrawerState({ kind: 'unset' }, context);
	return nextBrnDrawerState(initial, { type: 'measured', layout }, context).state;
}

export function after(
	state: BrnDrawerState,
	events: readonly BrnDrawerEvent[],
	context: BrnDrawerContext,
): BrnDrawerState {
	return events.reduce((current, event) => nextBrnDrawerState(current, event, context).state, state);
}

export type Row = 'resting' | 'pressed' | 'swiping' | 'dismissing' | 'awaiting-close' | 'dismissed' | 'destroyed';

export const rows: Record<Row, (context: BrnDrawerContext) => BrnDrawerState> = {
	resting,
	pressed: (context) =>
		after(resting(context), [{ type: 'swipe-pressed', source: mouse, pointer: pointer(0, 10) }], context),
	swiping: (context) =>
		after(
			resting(context),
			[
				{ type: 'swipe-pressed', source: mouse, pointer: pointer(0, 10) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(20, 30) },
			],
			context,
		),
	dismissing: (context) =>
		after(
			resting(context),
			[
				{ type: 'swipe-pressed', source: mouse, pointer: pointer(0, 10) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(200, 200) },
				{ type: 'swipe-released', source: mouse, pointer: pointer(200, 210) },
			],
			context,
		),
	'awaiting-close': (context) =>
		after(
			resting(context),
			[
				{ type: 'swipe-pressed', source: mouse, pointer: pointer(0, 10) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(200, 200) },
				{ type: 'swipe-released', source: mouse, pointer: pointer(200, 210) },
				{ type: 'swipe-close-answered', answer: 'waiting' },
			],
			context,
		),
	dismissed: (context) =>
		after(
			resting(context),
			[
				{ type: 'swipe-pressed', source: mouse, pointer: pointer(0, 10) },
				{ type: 'swipe-moved', source: mouse, pointer: pointer(200, 200) },
				{ type: 'swipe-released', source: mouse, pointer: pointer(200, 210) },
				{ type: 'swipe-close-answered', answer: 'closing' },
			],
			context,
		),
	destroyed: (context) => after(resting(context), [{ type: 'destroyed' }], context),
};

export type Column =
	| 'measured'
	| 'popup-unmounted'
	| 'snap-point-input'
	| 'snap-points-input'
	| 'snap-point-requested'
	| 'swipe-pressed'
	| 'swipe-attributed'
	| 'swipe-moved'
	| 'swipe-moved/cross-axis'
	| 'swipe-moved/other-pointer'
	| 'swipe-released'
	| 'swipe-released/other-pointer'
	| 'swipe-cancelled'
	| 'swipe-cancelled/other-pointer'
	| 'swipe-unclaimed'
	| 'swipe-unclaimed/other-pointer'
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

export const columns: Record<Column, BrnDrawerEvent> = {
	measured: { type: 'measured', layout: { ...layout, popupHeight: brnPx(320) } },
	'popup-unmounted': { type: 'popup-unmounted' },
	'snap-point-input': { type: 'snap-point-input', input: { kind: 'set', value: 1 } },
	'snap-points-input': { type: 'snap-points-input' },
	'snap-point-requested': { type: 'snap-point-requested', value: 1 },
	'swipe-pressed': { type: 'swipe-pressed', source: mouse, pointer: pointer(5, 40) },
	'swipe-attributed': { type: 'swipe-attributed', source: finger, pointer: pointer(5, 40) },
	'swipe-moved': { type: 'swipe-moved', source: mouse, pointer: pointer(30, 50) },
	'swipe-moved/cross-axis': {
		type: 'swipe-moved',
		source: mouse,
		pointer: { clientX: brnPx(30), clientY: brnPx(1), time: brnMs(50) },
	},
	'swipe-moved/other-pointer': { type: 'swipe-moved', source: otherMouse, pointer: pointer(30, 50) },
	'swipe-released': { type: 'swipe-released', source: mouse, pointer: pointer(20, 2000) },
	'swipe-released/other-pointer': { type: 'swipe-released', source: otherMouse, pointer: pointer(20, 2000) },
	'swipe-cancelled': { type: 'swipe-cancelled', source: mouse },
	'swipe-cancelled/other-pointer': { type: 'swipe-cancelled', source: otherMouse },
	'swipe-unclaimed': { type: 'swipe-unclaimed', source: mouse, reason: 'yielded-to-scroll' },
	'swipe-unclaimed/other-pointer': { type: 'swipe-unclaimed', source: otherMouse, reason: 'yielded-to-scroll' },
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
