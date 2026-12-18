import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import type { BrnDrawerContext, BrnDrawerEvent, BrnDrawerState } from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { BRN_DRAWER_NO_VISUAL, brnDrawerCombinedVisual, brnDrawerOwnVisual } from './brn-drawer-provider';
import { nextBrnDrawerState } from './brn-drawer-steps';

const context: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

function pointer(y: number, time: number) {
	return { pointerId: 1, clientX: brnPx(0), clientY: brnPx(y), time: brnMs(time) };
}

const events: readonly BrnDrawerEvent[] = [
	{
		type: 'measured',
		layout: { popupHeight: brnPx(200), popupWidth: brnPx(300), viewportHeight: brnPx(400), rootFontSize: brnPx(16) },
	},
	{ type: 'swipe-pressed', pointer: pointer(0, 10) },
	{ type: 'swipe-moved', pointer: pointer(50, 100) },
];

const swiping = events.reduce<BrnDrawerState>(
	(state, event) => nextBrnDrawerState(state, event, context).state,
	brnInitialDrawerState({ kind: 'unset' }, context),
);

describe('BrnDrawer visual state for the provider', () => {
	it('reports the swipe progress and the popup height of a drawer that is being swiped', () => {
		expect(brnDrawerOwnVisual(swiping, context, false)).toEqual({ swipeProgress: 0.25, frontmostHeight: 200 });
	});

	it('reports nothing for a nested drawer, a resting drawer or a destroyed one', () => {
		const resting = nextBrnDrawerState(swiping, { type: 'swipe-cancelled', pointerId: 1 }, context).state;
		expect(brnDrawerOwnVisual(swiping, context, true)).toEqual(BRN_DRAWER_NO_VISUAL);
		expect(brnDrawerOwnVisual(resting, context, false)).toEqual(BRN_DRAWER_NO_VISUAL);
		expect(brnDrawerOwnVisual({ kind: 'destroyed' }, context, false)).toEqual(BRN_DRAWER_NO_VISUAL);
	});

	it('combines the drawers of a provider and reads a value that is not finite as zero', () => {
		expect(
			brnDrawerCombinedVisual([
				{ swipeProgress: 0.5, frontmostHeight: 120 },
				{ swipeProgress: Number.NaN, frontmostHeight: Infinity },
				{ swipeProgress: 0.2, frontmostHeight: 80 },
			]),
		).toEqual({ swipeProgress: 0.5, frontmostHeight: 120 });
		expect(brnDrawerCombinedVisual([])).toEqual(BRN_DRAWER_NO_VISUAL);
	});
});
