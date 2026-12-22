import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { describe, expect, it } from 'vitest';
import type { BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import type { BrnDrawerSwipeAreaContext, BrnDrawerSwipeAreaEvent } from './brn-drawer-swipe-area';
import {
	type BrnDrawerSwipeAreasState,
	brnInitialDrawerSwipeAreas,
	nextBrnDrawerSwipeAreas,
} from './brn-drawer-swipe-areas';
import { brnDrawerSwipeDriver } from './brn-drawer-swipe-driver';

const closed: BrnDrawerSwipeAreaContext = { open: false, popupWidth: brnPx(300), popupHeight: brnPx(200) };
const opened: BrnDrawerSwipeAreaContext = { ...closed, open: true };
const first: BrnDrawerSwipeSource = { kind: 'touch', touchId: 1 };
const second: BrnDrawerSwipeSource = { kind: 'touch', touchId: 2 };

function at(y: number, time: number) {
	return { clientX: brnPx(10), clientY: brnPx(y), time: brnMs(time) };
}

function pressed(area: string, source: BrnDrawerSwipeSource, crossAxisTarget = false): BrnDrawerSwipeAreaEvent {
	return {
		type: 'area-pressed',
		area,
		trigger: toBrnTriggerId(area),
		source,
		input: 'touch',
		direction: 'up',
		pointer: at(300, 0),
		overControl: false,
		scroller: { kind: 'observed', overflowing: false, crossAxisTarget },
	};
}

function moved(area: string, source: BrnDrawerSwipeSource, y: number): BrnDrawerSwipeAreaEvent {
	return {
		type: 'area-moved',
		area,
		source,
		pointer: at(y, 16),
		control: { kind: 'observed', over: false },
		defaultPrevented: false,
		scrollEdge: { kind: 'observed', atScrollEdge: true },
	};
}

function after(
	events: readonly BrnDrawerSwipeAreaEvent[],
	context = closed,
	from = brnInitialDrawerSwipeAreas(),
): BrnDrawerSwipeAreasState {
	return events.reduce((state, event) => nextBrnDrawerSwipeAreas(state, event, context).state, from);
}

function described(state: BrnDrawerSwipeAreasState): readonly string[] {
	return state.gestures.map((gesture) => `${gesture.area} ${gesture.kind}`);
}

function movement(state: BrnDrawerSwipeAreasState): number | null {
	const context = {
		swipeDirection: 'down',
		snapPoints: [],
		defaultSnapPoint: null,
		snapToSequentialPoints: false,
		swipeEnabled: true,
	} as const;
	const driver = brnDrawerSwipeDriver(brnInitialDrawerState({ kind: 'unset' }, context), state, opened);
	return driver.kind === 'area' ? driver.visual.movement.y : null;
}

describe('BrnDrawer swipe areas', () => {
	const waiting = after([pressed('a', first, true)]);
	const both = after([pressed('b', second)], closed, waiting);

	it('keeps one gesture for each area that is touched', () => {
		expect(described(waiting)).toEqual(['a awaiting-axis']);
		expect(described(both)).toEqual(['a awaiting-axis', 'b swiping']);
	});

	it.each<readonly [BrnDrawerSwipeAreaEvent, readonly string[]]>([
		[{ type: 'area-released', area: 'b', source: second, time: brnMs(20) }, ['a awaiting-axis']],
		[{ type: 'area-cancelled', area: 'b', source: second, time: brnMs(20) }, ['a awaiting-axis']],
		[{ type: 'area-moved-other-button', area: 'b', source: second }, ['a awaiting-axis']],
		[{ type: 'area-moved-unpressed', area: 'b', source: second, pointer: at(300, 20) }, ['a awaiting-axis']],
		[{ type: 'area-disabled', area: 'b' }, ['a awaiting-axis']],
		[{ type: 'area-disabled', area: 'a' }, ['b swiping']],
		[{ type: 'area-released', area: 'a', source: first, time: brnMs(20) }, ['b swiping']],
		[{ type: 'area-released', area: 'c', source: first, time: brnMs(20) }, ['a awaiting-axis', 'b swiping']],
		[moved('a', first, 250), ['b swiping', 'a swiping']],
		[pressed('b', second, true), ['a awaiting-axis', 'b swiping']],
	])('changes only the gesture of the area that saw the event: %j', (event, gestures) => {
		expect(described(after([event], closed, both))).toEqual(gestures);
	});

	it('ends every wait when the drawer opens, and no swipe', () => {
		expect(described(after([{ type: 'drawer-opened' }], opened, both))).toEqual(['b swiping']);
	});

	it('gives every swipe the closed offset of the popup that mounted', () => {
		const running = after([moved('a', first, 250)], closed, both);
		const mounted = after(
			[
				{
					type: 'area-popup-mounted',
					popupTransform: { kind: 'observed', translation: { x: brnPx(0), y: brnPx(60) } },
				},
			],
			opened,
			running,
		);
		expect(mounted.gestures).toMatchObject([{ closed: { offset: 60 } }, { closed: { offset: 60 } }]);
	});

	it('shows the popup where the area that moved it last has put it', () => {
		const start = after([pressed('a', first), pressed('b', second)]);
		const one = after([moved('a', first, 250)], closed, start);
		const two = after([moved('b', second, 200)], opened, one);
		const back = after([moved('a', first, 240)], opened, two);
		expect([one, two, back].map(movement)).toEqual([150, 100, 140]);
		const ended = after([{ type: 'area-released', area: 'a', source: first, time: brnMs(20) }], opened, back);
		expect(movement(ended)).toBe(100);
	});
});
