import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerSwipingWithProgress } from './brn-drawer-derived';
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

function reports(context: BrnDrawerContext, travels: readonly number[]): readonly boolean[] {
	const at = (y: number, time: number) => ({ clientX: brnPx(0), clientY: brnPx(y), time: brnMs(time) });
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
	const states = travels.reduce<readonly BrnDrawerState[]>(
		(seen, y, index) => [
			...seen,
			next(seen.at(-1) ?? dragging, { type: 'swipe-moved', source: mouse, pointer: at(y, 100 + index * 50) }),
		],
		[],
	);
	return states.map(brnDrawerSwipingWithProgress);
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
		['does not start from a drag against the swipe direction', plain, [-120, 5, 10], [false, false, true]],
	])('%s', (_, context, travels, expected) => {
		expect(reports(context, travels)).toEqual(expected);
	});
});
