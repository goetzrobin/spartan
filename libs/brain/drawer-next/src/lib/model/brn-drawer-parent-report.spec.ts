import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerSwipeProgress, brnDrawerSwipingWithProgress } from './brn-drawer-derived';
import type { BrnDrawerContext, BrnDrawerEvent, BrnDrawerState, BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };
const plain: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};
const lowSnap: BrnDrawerContext = { ...plain, snapPoints: ['100px', '200px'], defaultSnapPoint: '100px' };
const fullSnap: BrnDrawerContext = { ...lowSnap, defaultSnapPoint: '200px' };

const oneSnap: BrnDrawerContext = { ...plain, snapPoints: ['100px'], defaultSnapPoint: '100px' };
const right: BrnDrawerContext = { ...oneSnap, swipeDirection: 'right' };

function drags(context: BrnDrawerContext, travels: readonly number[]): readonly BrnDrawerState[] {
	const at = (along: number, time: number) => ({
		clientX: brnPx(context.swipeDirection === 'right' ? along : 0),
		clientY: brnPx(context.swipeDirection === 'right' ? 0 : along),
		time: brnMs(time),
	});
	const start: readonly BrnDrawerEvent[] = [
		{
			type: 'measured',
			layout: { popupHeight: brnPx(200), popupWidth: brnPx(200), viewportHeight: brnPx(400), rootFontSize: brnPx(16) },
		},
		{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: at(0, 10) },
		{ type: 'swipe-moved', source: mouse, pointer: at(0, 20) },
	];
	const next = (state: BrnDrawerState, event: BrnDrawerEvent) => nextBrnDrawerState(state, event, context).state;
	const dragging = start.reduce(next, brnInitialDrawerState({ kind: 'unset' }, context));
	return travels.reduce<readonly BrnDrawerState[]>(
		(seen, along, index) => [
			...seen,
			next(seen.at(-1) ?? dragging, { type: 'swipe-moved', source: mouse, pointer: at(along, 100 + index * 50) }),
		],
		[],
	);
}

describe('BrnDrawer report to the parent drawer, from Base UI DrawerViewport.tsx', () => {
	it.each<readonly [string, BrnDrawerContext, readonly number[], readonly boolean[]]>([
		[
			'starts after 10px and stays until the progress is gone',
			plain,
			[9, 10, 5, 0, 5],
			[false, true, true, false, false],
		],
		['stays on while a snap point drag comes back from above', lowSnap, [-30, -5], [true, true]],
		['stays on at the snap point itself', lowSnap, [30, 0], [true, true]],
		['does not start at the fully open snap point without progress', fullSnap, [-20, 5, 10], [false, false, true]],
		['ends without travel at a single snap point', oneSnap, [30, 0], [true, false]],
		['ends without travel for a horizontal drawer with snap points', right, [30, 0], [true, false]],
		['does not start from a drag against the swipe direction', plain, [-120, 5, 10], [false, false, true]],
	])('%s', (_, context, travels, expected) => {
		expect(drags(context, travels).map(brnDrawerSwipingWithProgress)).toEqual(expected);
	});

	it.each<readonly [string, BrnDrawerContext, readonly number[], readonly number[]]>([
		['of a horizontal drawer with snap points', right, [0, 50, 0], [0, 0.25, 0]],
		['of a drawer with a single snap point', oneSnap, [0, 50, 0], [0, 0.25, 0]],
		['of an upward drag from a single snap point', oneSnap, [-50, 0, 50], [0.25, 0, 0]],
	])('measures the progress %s along the direction the drag took', (_, context, travels, expected) => {
		expect(drags(context, travels).map((state) => brnDrawerSwipeProgress(state, context))).toEqual(expected);
	});
});
