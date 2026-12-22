import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import {
	brnDrawerRelayedSwipeProgress,
	brnDrawerRestingProgress,
	brnDrawerSnapPointRange,
	brnDrawerSwipeProgress,
} from './brn-drawer-derived';
import type {
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerLive,
	BrnDrawerState,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import {
	brnDrawerNestedSwipeProgress,
	brnInitialDrawerNestingState,
	nextBrnDrawerNestingState,
} from './brn-drawer-nesting';
import { nextBrnDrawerState } from './brn-drawer-steps';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };
const snapping: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: ['100px', '200px'],
	defaultSnapPoint: '100px',
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

function at(y: number, time: number) {
	return { clientX: brnPx(10), clientY: brnPx(y), time: brnMs(time) };
}

function after(events: readonly BrnDrawerEvent[], context: BrnDrawerContext): BrnDrawerLive {
	const state = events.reduce<BrnDrawerState>(
		(current, event) => nextBrnDrawerState(current, event, context).state,
		brnInitialDrawerState({ kind: 'unset' }, context),
	);
	if (state.kind === 'destroyed') throw new Error('destroyed');
	return state;
}

const measured: BrnDrawerEvent = {
	type: 'measured',
	layout: { popupHeight: brnPx(300), popupWidth: brnPx(200), viewportHeight: brnPx(400), rootFontSize: brnPx(16) },
};

describe('BrnDrawer snap point progress, from Base UI DrawerViewport.tsx', () => {
	it('spans the two smallest snap point offsets of a vertical drawer', () => {
		const resting = after([measured], snapping);
		expect(brnDrawerSnapPointRange(resting, snapping)).toEqual({ minOffset: 100, range: 100 });
		expect(brnDrawerSnapPointRange(resting, { ...snapping, swipeDirection: 'right' })).toBeNull();
		expect(brnDrawerSnapPointRange(resting, { ...snapping, snapPoints: ['100px'] })).toBeNull();
		expect(brnDrawerSnapPointRange(after([], snapping), snapping)).toBeNull();
	});

	it('rests at the progress of the active snap point within that range', () => {
		const resting = after([measured], snapping);
		expect(brnDrawerRestingProgress(resting, snapping)).toBe(1);
		const expanded = { ...snapping, defaultSnapPoint: '200px' };
		expect(brnDrawerRestingProgress(after([measured], expanded), expanded)).toBe(0);
		expect(brnDrawerRestingProgress(resting, { ...snapping, snapPoints: [] })).toBe(0);
	});

	it('follows the drag from the active snap point while swiping', () => {
		const pressed: BrnDrawerEvent = {
			type: 'swipe-pressed',
			baseline: 'first-move',
			source: mouse,
			pointer: at(0, 10),
		};
		const upward = after(
			[
				measured,
				pressed,
				{ type: 'swipe-moved', source: mouse, pointer: at(0, 10) },
				{ type: 'swipe-moved', source: mouse, pointer: at(-50, 20) },
			],
			snapping,
		);
		expect(upward.kind).toBe('swiping');
		expect(brnDrawerSwipeProgress(upward, snapping)).toBe(0.5);
		expect(brnDrawerRestingProgress(upward, snapping)).toBe(0);
	});

	it('relays a nested drawer progress only while that drawer swipes', () => {
		const resting = after([measured], snapping);
		expect(brnDrawerRelayedSwipeProgress(resting, snapping, 0.3)).toBe(0.3);
		const child = 'child';
		const opened = nextBrnDrawerNestingState(brnInitialDrawerNestingState<string>(), {
			type: 'nested-drawer-opened',
			child,
		}).state;
		expect(brnDrawerNestedSwipeProgress(opened, () => 0.4)).toBe(0.4);
		const closing = nextBrnDrawerNestingState(opened, { type: 'nested-drawer-closed', child }).state;
		expect(brnDrawerNestedSwipeProgress(closing, () => 0.4)).toBe(0);
	});
});
