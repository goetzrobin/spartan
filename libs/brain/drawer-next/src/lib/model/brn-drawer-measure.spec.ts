import { brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerMeasuredHeight, brnDrawerPopupHeight } from './brn-drawer-derived';
import type { BrnDrawerContext, BrnDrawerEvent, BrnDrawerState } from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

const alone: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: true,
	nestedDrawerPresent: false,
};

const withNested: BrnDrawerContext = { ...alone, nestedDrawerPresent: true };

function measured(popupHeight: number): BrnDrawerEvent {
	return {
		type: 'measured',
		layout: {
			popupHeight: brnPx(popupHeight),
			popupWidth: brnPx(200),
			viewportHeight: brnPx(400),
			rootFontSize: brnPx(16),
		},
	};
}

function afterMeasures(context: BrnDrawerContext, first: number, second: number): BrnDrawerState {
	const initial = brnInitialDrawerState({ kind: 'unset' }, alone);
	const once = nextBrnDrawerState(initial, measured(first), alone).state;
	return nextBrnDrawerState(once, measured(second), context).state;
}

describe('BrnDrawer measured height', () => {
	it('keeps the last measured popup height while a nested drawer is present', () => {
		expect(brnDrawerPopupHeight(afterMeasures(withNested, 100, 150))).toBe(100);
	});

	it('takes a new popup height when no nested drawer is present', () => {
		expect(brnDrawerPopupHeight(afterMeasures(alone, 100, 150))).toBe(150);
	});

	it('takes the first popup height even while a nested drawer is present', () => {
		expect(brnDrawerPopupHeight(afterMeasures(withNested, 0, 150))).toBe(150);
	});

	it('publishes the measured height only while a nested drawer is present or the popup is ending', () => {
		expect(brnDrawerMeasuredHeight(100, true, false)).toBe(100);
		expect(brnDrawerMeasuredHeight(100, false, true)).toBe(100);
		expect(brnDrawerMeasuredHeight(100, false, false)).toBeNull();
		expect(brnDrawerMeasuredHeight(0, true, true)).toBeNull();
	});
});
