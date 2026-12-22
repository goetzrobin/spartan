import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerAsksSnapChange, brnDrawerDecided } from './brn-drawer-decision';
import { brnDrawerSelectedSnapPoint } from './brn-drawer-derived';
import type {
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerLayout,
	BrnDrawerState,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };

const layout: BrnDrawerLayout = {
	popupHeight: brnPx(400),
	popupWidth: brnPx(200),
	viewportHeight: brnPx(400),
	rootFontSize: brnPx(16),
};

const context: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [0.5, 1],
	defaultSnapPoint: 1,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

function pointer(y: number, time: number) {
	return { clientX: brnPx(0), clientY: brnPx(y), time: brnMs(time) };
}

function after(events: readonly BrnDrawerEvent[]): BrnDrawerState {
	const initial = brnInitialDrawerState({ kind: 'unset' }, context);
	return [{ type: 'measured', layout } as const, ...events].reduce<BrnDrawerState>(
		(state, event) => nextBrnDrawerState(state, event, context).state,
		initial,
	);
}

function selected(state: BrnDrawerState): unknown {
	return state.kind === 'destroyed' ? 'destroyed' : brnDrawerSelectedSnapPoint(state.snap, context);
}

const pressedAndDragged = after([
	{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
	{ type: 'swipe-moved', source: mouse, pointer: pointer(0, 10) },
	{ type: 'swipe-moved', source: mouse, pointer: pointer(100, 400) },
]);
const released: BrnDrawerEvent = { type: 'swipe-released', source: mouse, pointer: pointer(200, 2000) };

describe('BrnDrawer snap point change, answered by the parent', () => {
	it('asks to change the snap point when a swipe settles on another point', () => {
		const step = nextBrnDrawerState(pressedAndDragged, released, context);
		expect(brnDrawerAsksSnapChange(step)).toBe(true);
		expect(selected(step.state)).toBe(0.5);
	});

	it('takes the new snap point when the change is allowed', () => {
		const step = nextBrnDrawerState(pressedAndDragged, released, context);
		expect(brnDrawerDecided(pressedAndDragged, step, 'allowed')).toBe(step);
	});

	it('keeps the old snap point, but still ends the swipe, when the change is cancelled', () => {
		const step = brnDrawerDecided(
			pressedAndDragged,
			nextBrnDrawerState(pressedAndDragged, released, context),
			'cancelled',
		);
		expect(selected(step.state)).toBe(1);
		expect(step.state.kind).toBe('resting');
		expect(step.commands.map((command) => command.type)).toEqual(['release-pointer']);
	});

	it('keeps the old snap point when the reset to the default on close is cancelled', () => {
		const settled = brnDrawerDecided(
			pressedAndDragged,
			nextBrnDrawerState(pressedAndDragged, released, context),
			'allowed',
		).state;
		const step = nextBrnDrawerState(settled, { type: 'closed', reason: 'escape-key' }, context);
		expect(selected(step.state)).toBe(1);
		expect(selected(brnDrawerDecided(settled, step, 'cancelled').state)).toBe(0.5);
	});

	it('asks nothing when a step does not change the snap point', () => {
		const step = nextBrnDrawerState(after([]), { type: 'measured', layout }, context);
		expect(brnDrawerAsksSnapChange(step)).toBe(false);
		expect(brnDrawerDecided(after([]), step, 'cancelled').state).toEqual(step.state);
	});

	it('rejects the dismissal when the change to no snap point is cancelled', () => {
		const flicked: BrnDrawerEvent = { type: 'swipe-released', source: mouse, pointer: pointer(380, 420) };
		const dragged = after([
			{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
			{ type: 'swipe-moved', source: mouse, pointer: pointer(0, 10) },
			{ type: 'swipe-moved', source: mouse, pointer: pointer(300, 400) },
		]);
		const step = nextBrnDrawerState(dragged, flicked, context);
		expect(step.state.kind).toBe('dismissing');
		const cancelled = brnDrawerDecided(dragged, step, 'cancelled');
		expect(cancelled.state.kind).toBe('resting');
		expect(selected(cancelled.state)).toBe(1);
		expect(cancelled.commands.map((command) => command.type)).toEqual(['release-pointer']);
		expect(brnDrawerDecided(dragged, step, 'allowed').commands.map((command) => command.type)).toEqual([
			'release-pointer',
			'emit-snap-point-change',
			'request-swipe-close',
		]);
	});
});
