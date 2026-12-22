import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerSwipeMovement } from './brn-drawer-derived';
import type { BrnDrawerContext, BrnDrawerEvent, BrnDrawerState, BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };
const base: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: ['100px', '200px'],
	defaultSnapPoint: '200px',
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

type Point = readonly [number, number];

function dragged(context: BrnDrawerContext, path: readonly Point[]): BrnDrawerState {
	const at = ([x, y]: Point, time: number) => ({ clientX: brnPx(x), clientY: brnPx(y), time: brnMs(time) });
	const events: readonly BrnDrawerEvent[] = [
		{
			type: 'measured',
			layout: { popupHeight: brnPx(200), popupWidth: brnPx(200), viewportHeight: brnPx(400), rootFontSize: brnPx(16) },
		},
		{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: at([0, 0], 10) },
		{ type: 'swipe-moved', source: mouse, pointer: at([0, 0], 20) },
		...path.map<BrnDrawerEvent>((point, index) => ({
			type: 'swipe-moved',
			source: mouse,
			pointer: at(point, 1000 * (index + 1)),
		})),
	];
	return events.reduce<BrnDrawerState>(
		(state, event) => nextBrnDrawerState(state, event, context).state,
		brnInitialDrawerState({ kind: 'unset' }, context),
	);
}

function released(context: BrnDrawerContext, path: readonly Point[]): string {
	const release: BrnDrawerEvent = { type: 'swipe-released', source: mouse, time: brnMs(9000) };
	return nextBrnDrawerState(dragged(context, path), release, context).state.kind;
}

describe('BrnDrawer drags that differ from Base UI on purpose', () => {
	it('dismisses a horizontal drawer with snap points past its threshold after a reversal, which Base UI cancels by the size of the first move (useSwipeDismiss.ts:687-702)', () => {
		const right: BrnDrawerContext = { ...base, swipeDirection: 'right' };
		expect(
			released(right, [
				[150, 0],
				[120, 0],
			]),
		).toBe('dismissing');
		expect(
			released(right, [
				[5, 0],
				[150, 0],
				[120, 0],
			]),
		).toBe('dismissing');
	});

	it('restores an upward drag of a down drawer without a valid snap point, which Base UI dismisses in both directions (DrawerViewport.tsx:146-149)', () => {
		const invalid: BrnDrawerContext = { ...base, snapPoints: ['none'], defaultSnapPoint: null };
		expect(released(invalid, [[0, -120]])).toBe('resting');
		expect(released(invalid, [[0, 120]])).toBe('dismissing');
	});

	it('holds an unowned drag of that drawer to half the popup, where Base UI dismisses past 40px (useSwipeDismiss.ts:34, 185-188)', () => {
		const invalid: BrnDrawerContext = { ...base, snapPoints: ['none'], defaultSnapPoint: null };
		expect(released(invalid, [[150, 60]])).toBe('resting');
		expect(released(invalid, [[150, 101]])).toBe('dismissing');
	});

	it('resists an overdrag of an up drawer as of a down one, where Base UI resists only for down (DrawerViewport.tsx:300)', () => {
		const up: BrnDrawerContext = { ...base, swipeDirection: 'up' };
		expect(brnDrawerSwipeMovement(dragged(up, [[0, 49]]), up)).toEqual({ x: 0, y: 7 });
		expect(brnDrawerSwipeMovement(dragged(base, [[0, -49]]), base)).toEqual({ x: 0, y: -7 });
	});
});
