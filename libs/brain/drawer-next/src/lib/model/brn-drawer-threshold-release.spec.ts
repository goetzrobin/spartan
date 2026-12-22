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

describe('BrnDrawer drags decided by their travel, from Base UI useSwipeDismiss.ts', () => {
	const right: BrnDrawerContext = { ...base, swipeDirection: 'right' };
	const invalid: BrnDrawerContext = { ...base, snapPoints: ['none'], defaultSnapPoint: null };
	const across = (travels: readonly number[]) => travels.map<Point>((x) => [x, 0]);

	it.each<readonly [readonly number[], string]>([
		[[150], 'dismissing'],
		[[150, 120], 'resting'],
		[[150, 149], 'resting'],
		[[12, 60, 150, 149], 'resting'],
		[[5, 150, 120], 'dismissing'],
		[[5, 60, 150, 120], 'dismissing'],
		[[150, 120, 230], 'dismissing'],
		[[150, 120, 220], 'resting'],
	])('cancels the dismissal of a horizontal drawer with snap points on a reversal: %j is %s', (travels, kind) => {
		expect(released(right, across(travels))).toBe(kind);
	});

	it('dismisses a drawer without a valid snap point in both directions', () => {
		expect(released(invalid, [[0, -101]])).toBe('dismissing');
		expect(released(invalid, [[0, -100]])).toBe('resting');
		expect(released(invalid, [[0, 101]])).toBe('dismissing');
	});

	it('does not cancel the dismissal of that drawer on a reversal, since it takes both directions', () => {
		expect(
			released(invalid, [
				[0, 150],
				[0, 120],
			]),
		).toBe('dismissing');
	});

	it('dismisses an unowned drag of that drawer past 40px', () => {
		expect(released(invalid, [[150, 41]])).toBe('dismissing');
		expect(released(invalid, [[150, -41]])).toBe('dismissing');
		expect(released(invalid, [[150, 40]])).toBe('resting');
	});

	it('resists an overdrag of a down drawer only', () => {
		const up: BrnDrawerContext = { ...base, swipeDirection: 'up' };
		expect(brnDrawerSwipeMovement(dragged(up, [[0, 49]]), up)).toEqual({ x: 0, y: 49 });
		expect(brnDrawerSwipeMovement(dragged(base, [[0, -49]]), base)).toEqual({ x: 0, y: -7 });
	});
});
