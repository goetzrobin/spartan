import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { describe, expect, it } from 'vitest';
import type { BrnDrawerContext, BrnDrawerEvent, BrnDrawerState, BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';
import type { BrnDrawerSwipeAreaContext, BrnDrawerSwipeAreaEvent } from './brn-drawer-swipe-area';
import {
	type BrnDrawerSwipeAreasState,
	brnInitialDrawerSwipeAreas,
	nextBrnDrawerSwipeAreas,
} from './brn-drawer-swipe-areas';
import {
	brnDrawerDriverBackdropProgress,
	brnDrawerDriverHoldsTransition,
	brnDrawerDriverMovement,
	brnDrawerDriverOpenProgress,
	brnDrawerDriverSwiping,
	brnDrawerSwipeDriver,
} from './brn-drawer-swipe-driver';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };
const context: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};
const areaOpen: BrnDrawerSwipeAreaContext = { open: true, popupWidth: brnPx(300), popupHeight: brnPx(200) };

function at(y: number, time: number) {
	return { clientX: brnPx(10), clientY: brnPx(y), time: brnMs(time) };
}

const popupEvents: readonly BrnDrawerEvent[] = [
	{
		type: 'measured',
		layout: { popupHeight: brnPx(200), popupWidth: brnPx(300), viewportHeight: brnPx(400), rootFontSize: brnPx(16) },
	},
	{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: at(0, 10) },
	{ type: 'swipe-moved', source: mouse, pointer: at(0, 10) },
	{ type: 'swipe-moved', source: mouse, pointer: at(50, 100) },
];

const resting = brnInitialDrawerState({ kind: 'unset' }, context);
const popupSwiping = popupEvents.reduce<BrnDrawerState>(
	(state, event) => nextBrnDrawerState(state, event, context).state,
	resting,
);

const popupPressed = popupEvents
	.slice(0, 2)
	.reduce<BrnDrawerState>((state, event) => nextBrnDrawerState(state, event, context).state, resting);

const areaEvents: readonly BrnDrawerSwipeAreaEvent[] = [
	{
		type: 'area-pressed',
		area: 'area',
		trigger: toBrnTriggerId('area'),
		source: mouse,
		input: 'mouse',
		direction: 'up',
		pointer: at(300, 0),
		overControl: false,
		scroller: { kind: 'not-observed' },
	},
	{
		type: 'area-moved',
		area: 'area',
		source: mouse,
		pointer: at(250, 16),
		control: { kind: 'observed', over: false },
		defaultPrevented: false,
		scrollEdge: { kind: 'not-observed' },
	},
];

const areaSwiping = areaEvents.reduce<BrnDrawerSwipeAreasState>(
	(state, event) => nextBrnDrawerSwipeAreas(state, event, { ...areaOpen, open: false }).state,
	brnInitialDrawerSwipeAreas(),
);

describe('BrnDrawer swipe driver', () => {
	it('names no driver while neither the popup nor a swipe area swipes', () => {
		const driver = brnDrawerSwipeDriver(resting, brnInitialDrawerSwipeAreas(), areaOpen);
		expect(driver).toEqual({ kind: 'none' });
		expect(brnDrawerDriverSwiping(driver)).toBe(false);
		expect(brnDrawerDriverHoldsTransition(driver)).toBe(false);
	});

	it('names the popup while the popup swipes, and moves it by its own offset', () => {
		const driver = brnDrawerSwipeDriver(popupSwiping, brnInitialDrawerSwipeAreas(), areaOpen);
		expect(driver).toEqual({ kind: 'popup' });
		expect(brnDrawerDriverSwiping(driver)).toBe(true);
		expect(brnDrawerDriverHoldsTransition(driver)).toBe(false);
		expect(brnDrawerDriverMovement(driver, popupSwiping, context)).toEqual({ x: brnPx(0), y: brnPx(50) });
		expect(brnDrawerDriverOpenProgress(driver, popupSwiping, context, true)).toBe(0.25);
		expect(brnDrawerDriverBackdropProgress(driver, popupSwiping, context, true)).toBe(0.25);
	});

	it('names a pressed driver from the press, before the drag is attributed, which marks swiping but does not move', () => {
		const driver = brnDrawerSwipeDriver(popupPressed, brnInitialDrawerSwipeAreas(), areaOpen);
		expect(driver).toEqual({ kind: 'pressed' });
		expect(brnDrawerDriverSwiping(driver)).toBe(true);
		expect(brnDrawerDriverHoldsTransition(driver)).toBe(false);
		expect(brnDrawerDriverMovement(driver, popupPressed, context)).toEqual({ x: brnPx(0), y: brnPx(0) });
		expect(brnDrawerDriverOpenProgress(driver, popupPressed, context, true)).toBe(
			brnDrawerDriverOpenProgress({ kind: 'none' }, popupPressed, context, true),
		);
	});

	it('names the swipe area once its swipe moves the open popup, ahead of the popup', () => {
		const driver = brnDrawerSwipeDriver(popupSwiping, areaSwiping, areaOpen);
		expect(driver).toEqual({ kind: 'area', visual: { movement: { x: brnPx(0), y: brnPx(150) }, progress: 0.25 } });
		expect(brnDrawerDriverSwiping(driver)).toBe(true);
		expect(brnDrawerDriverHoldsTransition(driver)).toBe(true);
		expect(brnDrawerDriverMovement(driver, popupSwiping, context)).toEqual({ x: brnPx(0), y: brnPx(150) });
		expect(brnDrawerDriverOpenProgress(driver, popupSwiping, context, true)).toBe(0.25);
		expect(brnDrawerDriverBackdropProgress(driver, popupSwiping, context, true)).toBe(0.75);
	});

	it('names no driver for a swipe-area swipe while the drawer is still closed', () => {
		expect(brnDrawerSwipeDriver(resting, areaSwiping, { ...areaOpen, open: false })).toEqual({ kind: 'none' });
	});

	it('decides every pair of a drawer and a swipe-area gesture: an area that moves the open popup wins', () => {
		const drawers = { resting, popupPressed, popupSwiping } as const;
		const areas = { idle: brnInitialDrawerSwipeAreas(), areaSwiping } as const;
		const table: Record<keyof typeof drawers, Record<keyof typeof areas, string>> = {
			resting: { idle: 'none', areaSwiping: 'area' },
			popupPressed: { idle: 'pressed', areaSwiping: 'area' },
			popupSwiping: { idle: 'popup', areaSwiping: 'area' },
		};
		for (const drawer of Object.keys(drawers) as (keyof typeof drawers)[]) {
			for (const area of Object.keys(areas) as (keyof typeof areas)[]) {
				expect(brnDrawerSwipeDriver(drawers[drawer], areas[area], areaOpen).kind).toBe(table[drawer][area]);
			}
		}
	});
});
