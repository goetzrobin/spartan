import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { describe, expect, it } from 'vitest';
import { type BrnDrawerContext, type BrnDrawerSwipeSource, brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';
import {
	type BrnDrawerSwipeAreaContext,
	type BrnDrawerSwipeAreaEvent,
	type BrnDrawerSwipeAreaState,
	brnInitialDrawerSwipeArea,
	nextBrnDrawerSwipeArea,
} from './brn-drawer-swipe-area';
import {
	brnDrawerOppositeDirection,
	brnDrawerPointerInput,
	brnDrawerSwipeAreaContextOf,
	brnDrawerSwipeAreaEnabled,
	brnDrawerSwipeAreaReadsControl,
	brnDrawerSwipeAreaRunBy,
	brnDrawerSwipeAreaSwiping,
	brnDrawerSwipeAreaVisual,
} from './brn-drawer-swipe-area-derived';
import { brnDrawerSwipeAreaResolveClosed, brnDrawerSwipeOpenThreshold } from './brn-drawer-swipe-area-geometry';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };
const closed: BrnDrawerSwipeAreaContext = { open: false, popupWidth: brnPx(300), popupHeight: brnPx(200) };
const opened: BrnDrawerSwipeAreaContext = { ...closed, open: true };

function at(x: number, y: number, time: number) {
	return { clientX: brnPx(x), clientY: brnPx(y), time: brnMs(time) };
}

const pressed: BrnDrawerSwipeAreaEvent = {
	type: 'area-pressed',
	area: 'area',
	trigger: toBrnTriggerId('area'),
	source: mouse,
	input: 'mouse',
	direction: 'up',
	pointer: at(10, 300, 0),
	overControl: false,
	scroller: { kind: 'not-observed' },
};

function moved(x: number, y: number, time: number, source = mouse): BrnDrawerSwipeAreaEvent {
	return {
		type: 'area-moved',
		area: 'area',
		source,
		pointer: at(x, y, time),
		control: { kind: 'observed', over: false },
		defaultPrevented: false,
		scrollEdge: { kind: 'not-observed' },
	};
}

function after(events: readonly BrnDrawerSwipeAreaEvent[]): BrnDrawerSwipeAreaState {
	return events.reduce(
		(state, event) => nextBrnDrawerSwipeArea(state, event, closed).state,
		brnInitialDrawerSwipeArea(),
	);
}

const rows = { idle: brnInitialDrawerSwipeArea(), 'swiping/unlocked': after([pressed]) };

describe('BrnDrawer swipe area derived values', () => {
	it('opens past half the popup size, or past 40px when the popup has no size', () => {
		expect(brnDrawerSwipeOpenThreshold(brnPx(200))).toBe(100);
		expect(brnDrawerSwipeOpenThreshold(brnPx(0))).toBe(40);
	});

	it('names the opposite of a direction', () => {
		expect((['up', 'down', 'left', 'right'] as const).map(brnDrawerOppositeDirection)).toEqual([
			'down',
			'up',
			'right',
			'left',
		]);
	});

	it('moves the open popup from its closed offset toward rest, damped past the popup size', () => {
		const movedTo = (y: number) => after([pressed, moved(10, y, 16)]);
		expect(brnDrawerSwipeAreaVisual(movedTo(250), opened)).toEqual({
			movement: { x: brnPx(0), y: brnPx(150) },
			progress: 0.25,
		});
		expect(brnDrawerSwipeAreaVisual(movedTo(0), opened)).toEqual({
			movement: { x: brnPx(0), y: brnPx(-10) },
			progress: 1,
		});
		expect(brnDrawerSwipeAreaVisual(movedTo(250), closed)).toBeNull();
		expect(brnDrawerSwipeAreaVisual(movedTo(250), { ...opened, popupHeight: brnPx(0) })).toBeNull();
	});

	it('keeps the popup where it was when a second finger restarts the swipe, until the new swipe has gone 1px', () => {
		const finger = (touchId: number): BrnDrawerSwipeSource => ({ kind: 'touch', touchId });
		const running = after([{ ...pressed, source: finger(1) }, moved(10, 250, 16, finger(1))]);
		const before = brnDrawerSwipeAreaVisual(running, opened);
		const restarted = nextBrnDrawerSwipeArea(running, { ...pressed, source: finger(2) }, opened).state;
		expect(restarted).toMatchObject({ phase: 'unlocked' });
		expect(before).toMatchObject({ movement: { y: 150 } });
		expect(brnDrawerSwipeAreaVisual(restarted, opened)).toEqual(before);
		const barely = nextBrnDrawerSwipeArea(restarted, moved(10, 299.5, 24, finger(2)), opened).state;
		expect(barely).toMatchObject({ phase: 'open-axis' });
		expect(brnDrawerSwipeAreaVisual(barely, opened)).toEqual(before);
		const taken = nextBrnDrawerSwipeArea(restarted, moved(10, 290, 32, finger(2)), opened).state;
		expect(taken).toMatchObject({ phase: 'open-axis', shown: { kind: 'kept', offset: { x: 0, y: -10 } } });
		expect(brnDrawerSwipeAreaVisual(taken, opened)).toMatchObject({ movement: { y: 190 } });
	});

	it('enables an area while the drawer is closed or while that area swipes, never while disabled', () => {
		expect(brnDrawerSwipeAreaEnabled(false, false, false)).toBe(true);
		expect(brnDrawerSwipeAreaEnabled(false, true, false)).toBe(false);
		expect(brnDrawerSwipeAreaEnabled(false, true, true)).toBe(true);
		expect(brnDrawerSwipeAreaEnabled(true, false, false)).toBe(false);
		expect(brnDrawerSwipeAreaEnabled(true, true, true)).toBe(false);
	});

	it('reports a swipe only while the gesture swipes', () => {
		expect(brnDrawerSwipeAreaSwiping(rows['swiping/unlocked'])).toBe(true);
		expect(brnDrawerSwipeAreaSwiping(after([{ ...pressed, overControl: true }]))).toBe(false);
		expect(brnDrawerSwipeAreaSwiping(rows.idle)).toBe(false);
	});

	it('knows which pointer runs a swipe', () => {
		const running = rows['swiping/unlocked'];
		expect(brnDrawerSwipeAreaRunBy(running, mouse)).toBe(true);
		expect(brnDrawerSwipeAreaRunBy(running, { kind: 'pointer', pointerId: 2 })).toBe(false);
		expect(brnDrawerSwipeAreaRunBy(after([{ ...pressed, overControl: true }]), mouse)).toBe(false);
	});

	it('needs to know about a control under the point only while a press waits', () => {
		expect(brnDrawerSwipeAreaReadsControl(after([{ ...pressed, overControl: true }]))).toBe(true);
		expect(brnDrawerSwipeAreaReadsControl(rows['swiping/unlocked'])).toBe(false);
		expect(brnDrawerSwipeAreaReadsControl(rows.idle)).toBe(false);
	});

	it('reads a pen as a pen and every other non-touch pointer as a mouse', () => {
		expect(['pen', 'mouse', ''].map(brnDrawerPointerInput)).toEqual(['pen', 'mouse', 'mouse']);
	});

	it('resolves the closed offset from the rendered transform, capped at the popup size, once', () => {
		const size = { popupWidth: brnPx(100), popupHeight: brnPx(200) };
		const seen = (x: number, y: number) => ({ kind: 'observed', translation: { x: brnPx(x), y: brnPx(y) } }) as const;
		const unresolved = { kind: 'unresolved' } as const;
		expect(brnDrawerSwipeAreaResolveClosed(unresolved, seen(60, 0), 'right', size)).toEqual({
			kind: 'resolved',
			offset: 60,
		});
		expect(brnDrawerSwipeAreaResolveClosed(unresolved, seen(-160, 0), 'left', size)).toEqual({
			kind: 'resolved',
			offset: 100,
		});
		expect(brnDrawerSwipeAreaResolveClosed(unresolved, seen(60, 0.4), 'up', size)).toEqual({
			kind: 'resolved',
			offset: 200,
		});
		expect(brnDrawerSwipeAreaResolveClosed(unresolved, { kind: 'not-observed' }, 'up', size)).toEqual(unresolved);
		expect(
			brnDrawerSwipeAreaResolveClosed(unresolved, seen(60, 0), 'right', { ...size, popupWidth: brnPx(0) }),
		).toEqual(unresolved);
		const resolved = { kind: 'resolved', offset: brnPx(30) } as const;
		expect(brnDrawerSwipeAreaResolveClosed(resolved, seen(60, 0), 'right', size)).toBe(resolved);
	});

	it('counts a popup that is no longer mounted as one without a size', () => {
		const context: BrnDrawerContext = {
			swipeDirection: 'down',
			snapPoints: [],
			defaultSnapPoint: null,
			snapToSequentialPoints: false,
			swipeEnabled: true,
		};
		const layout = {
			popupHeight: brnPx(200),
			popupWidth: brnPx(300),
			viewportHeight: brnPx(400),
			rootFontSize: brnPx(16),
		};
		const mounted = nextBrnDrawerState(
			brnInitialDrawerState({ kind: 'unset' }, context),
			{ type: 'measured', layout },
			context,
		).state;
		const unmounted = nextBrnDrawerState(mounted, { type: 'popup-unmounted' }, context).state;
		expect(brnDrawerSwipeAreaContextOf(mounted, false)).toMatchObject({ popupWidth: 300, popupHeight: 200 });
		expect(brnDrawerSwipeAreaContextOf(unmounted, false)).toMatchObject({ popupWidth: 0, popupHeight: 0 });
	});
});
