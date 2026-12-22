import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerSwipeMovement } from './brn-drawer-derived';
import type {
	BrnDrawerCommand,
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerLayout,
	BrnDrawerState,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { brnDrawerReleaseScalar } from './brn-drawer-release';
import type { BrnDrawerSnapPoint } from './brn-drawer-snap-points';
import { nextBrnDrawerState } from './brn-drawer-steps';

const mouse: BrnDrawerSwipeSource = { kind: 'pointer', pointerId: 1 };

type Step = { readonly type: 'down' | 'move' | 'up'; readonly x: number; readonly y: number; readonly time: number };

interface Run {
	readonly state: BrnDrawerState;
	readonly commands: readonly BrnDrawerCommand[];
}

function context(overrides: Partial<BrnDrawerContext>): BrnDrawerContext {
	return {
		swipeDirection: 'down',
		snapPoints: [],
		defaultSnapPoint: null,
		snapToSequentialPoints: false,
		swipeEnabled: true,
		...overrides,
	};
}

function measured(popupHeight: number, popupWidth: number, viewportHeight: number): BrnDrawerEvent {
	const layout: BrnDrawerLayout = {
		popupHeight: brnPx(popupHeight),
		popupWidth: brnPx(popupWidth),
		viewportHeight: brnPx(viewportHeight),
		rootFontSize: brnPx(16),
	};
	return { type: 'measured', layout };
}

function eventOf(step: Step): BrnDrawerEvent {
	const pointer = { clientX: brnPx(step.x), clientY: brnPx(step.y), time: brnMs(step.time) };
	switch (step.type) {
		case 'down':
			return { type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer };
		case 'move':
			return { type: 'swipe-moved', source: mouse, pointer };
		case 'up':
			return { type: 'swipe-released', source: mouse, time: pointer.time };
	}
}

function swipe(at: BrnDrawerContext, size: BrnDrawerEvent, steps: readonly Step[]): Run {
	const initial: Run = { state: brnInitialDrawerState({ kind: 'unset' }, at), commands: [] };
	return [size, ...steps.map(eventOf)].reduce<Run>((run, event) => {
		const step = nextBrnDrawerState(run.state, event, at);
		return { state: step.state, commands: [...run.commands, ...step.commands] };
	}, initial);
}

function timedRightSwipe(startX: number, endX: number, start: number, move: number, end: number): readonly Step[] {
	return [
		{ type: 'down', x: startX, y: 100, time: start },
		{ type: 'move', x: startX + 1, y: 100, time: move },
		{ type: 'move', x: endX, y: 100, time: end - 1 },
		{ type: 'up', x: endX, y: 100, time: end },
	];
}

function settledOn(run: Run): BrnDrawerSnapPoint | null | 'no change' {
	const last = run.commands.filter((command) => command.type === 'emit-snap-point-change').at(-1);
	return last?.type === 'emit-snap-point-change' ? last.change.value : 'no change';
}

function dismissed(run: Run): boolean {
	return run.commands.some((command) => command.type === 'request-swipe-close');
}

const snapPoints: readonly BrnDrawerSnapPoint[] = ['100px', '300px', 1];
const tall = measured(600, 600, 600);

function sequentialFrom(defaultSnapPoint: BrnDrawerSnapPoint): BrnDrawerContext {
	return context({ snapPoints, defaultSnapPoint, snapToSequentialPoints: true });
}

describe('BrnDrawer swipe release', () => {
	it('uses a size-based swipe threshold, half the popup width (as drw-2)', () => {
		const right = context({ swipeDirection: 'right' });
		const size = measured(300, 200, 600);

		expect(dismissed(swipe(right, size, timedRightSwipe(100, 190, 1000, 1100, 1600)))).toBe(false);
		expect(dismissed(swipe(right, size, timedRightSwipe(100, 220, 2000, 2100, 2600)))).toBe(true);
	});

	it.each([false, true])('advances on a short flick with a trailing stationary sample: %s (as drw-21)', (phantom) => {
		const run = swipe(sequentialFrom('100px'), tall, [
			{ type: 'down', x: 100, y: 500, time: 992 },
			{ type: 'move', x: 100, y: 500, time: 1000 },
			{ type: 'move', x: 100, y: 488, time: 1016 },
			{ type: 'move', x: 100, y: 476, time: 1032 },
			{ type: 'move', x: 100, y: 464, time: 1048 },
			...(phantom ? [{ type: 'move' as const, x: 100, y: 463.5, time: 1064 }] : []),
			{ type: 'up', x: 100, y: phantom ? 463.5 : 464, time: phantom ? 1072 : 1056 },
		]);

		expect(settledOn(run)).toBe('300px');
	});

	it('stays on the current snap point after repeated stationary samples (as drw-22)', () => {
		const run = swipe(sequentialFrom('100px'), tall, [
			{ type: 'down', x: 100, y: 500, time: 992 },
			{ type: 'move', x: 100, y: 500, time: 1000 },
			{ type: 'move', x: 100, y: 460, time: 1016 },
			{ type: 'move', x: 100, y: 460, time: 1032 },
			{ type: 'move', x: 100, y: 460, time: 1048 },
			{ type: 'move', x: 100, y: 460, time: 1064 },
			{ type: 'up', x: 100, y: 460, time: 1072 },
		]);

		expect(settledOn(run)).toBe('100px');
	});

	it('chooses the nearest sequential snap point on a slow drag (as drw-26)', () => {
		const run = swipe(sequentialFrom('100px'), tall, [
			{ type: 'down', x: 100, y: 500, time: 1000 },
			{ type: 'move', x: 100, y: 499, time: 1010 },
			{ type: 'move', x: 100, y: 350, time: 2010 },
			{ type: 'up', x: 100, y: 350, time: 2011 },
		]);

		expect(settledOn(run)).toBe('300px');
	});

	it('advances a sequential snap point toward dismissal (as drw-27)', () => {
		const run = swipe(sequentialFrom(1), tall, [
			{ type: 'down', x: 100, y: 100, time: 1000 },
			{ type: 'move', x: 100, y: 101, time: 1010 },
			{ type: 'move', x: 100, y: 140, time: 1020 },
			{ type: 'up', x: 100, y: 140, time: 1021 },
		]);

		expect(settledOn(run)).toBe('300px');
		expect(dismissed(run)).toBe(false);
	});

	it('dismisses past the final sequential snap point and clears the snap point first', () => {
		const run = swipe(sequentialFrom('100px'), tall, [
			{ type: 'down', x: 100, y: 100, time: 1000 },
			{ type: 'move', x: 100, y: 101, time: 1010 },
			{ type: 'move', x: 100, y: 140, time: 1020 },
			{ type: 'up', x: 100, y: 140, time: 1021 },
		]);

		expect(settledOn(run)).toBeNull();
		expect(dismissed(run)).toBe(true);
		expect(run.state.kind).toBe('dismissing');
	});

	it('moves the popup from the first pixel after the move that sets the baseline, as Base UI', () => {
		const at = context({});
		const run = swipe(at, tall, [
			{ type: 'down', x: 100, y: 100, time: 1000 },
			{ type: 'move', x: 100, y: 105, time: 1010 },
		]);

		expect(brnDrawerSwipeMovement(run.state, at)).toEqual({ x: 0, y: 0 });
		const moved = nextBrnDrawerState(run.state, eventOf({ type: 'move', x: 100, y: 106, time: 1020 }), at);
		expect(brnDrawerSwipeMovement(moved.state, at)).toEqual({ x: 0, y: 1 });
	});

	it('dismisses a drag that never belonged to the drawer by its travel alone, without a release strength, as Base UI', () => {
		const at = context({});
		const drift = (y: number) =>
			swipe(at, measured(200, 200, 600), [
				{ type: 'down', x: 0, y: 0, time: 1000 },
				{ type: 'move', x: 0, y: 0, time: 1010 },
				{ type: 'move', x: 150, y: 60, time: 1030 },
				{ type: 'move', x: 300, y, time: 1050 },
				{ type: 'up', x: 300, y, time: 1055 },
			]);

		expect(drift(101).state).toMatchObject({ kind: 'dismissing', scalar: null });
		expect(drift(100).state.kind).toBe('resting');
	});

	it('dismisses a horizontal drawer with snap points by its travel, without a release strength, as Base UI', () => {
		const run = swipe(context({ swipeDirection: 'right', snapPoints: ['100px'] }), measured(200, 200, 600), [
			{ type: 'down', x: 0, y: 0, time: 1000 },
			{ type: 'move', x: 0, y: 0, time: 1010 },
			{ type: 'move', x: 150, y: 0, time: 1110 },
			{ type: 'up', x: 150, y: 0, time: 1115 },
		]);

		expect(run.state).toMatchObject({ kind: 'dismissing', scalar: null, snapEffect: { kind: 'kept' } });
		expect(settledOn(run)).toBe('no change');
		const at = context({ swipeDirection: 'right', snapPoints: ['100px'] });
		const refused = nextBrnDrawerState(run.state, { type: 'swipe-close-answered', answer: 'refused' }, at);
		expect([refused.state.kind, refused.commands]).toEqual(['resting', []]);
		const closing = nextBrnDrawerState(run.state, { type: 'swipe-close-answered', answer: 'closing' }, at);
		expect([closing.state.kind, closing.commands]).toEqual([
			'dismissed',
			[{ type: 'emit-snap-point-change', change: { kind: 'swipe-closed', value: null } }],
		]);
	});

	it('keeps the popup where it is when a release dismisses it and clears the snap point', () => {
		const at = context({ snapPoints: ['60px', '200px'], defaultSnapPoint: null });
		const start = swipe(at, measured(200, 200, 600), []).state;
		const active = nextBrnDrawerState(start, { type: 'snap-point-requested', value: '60px' }, at).state;
		const moves: readonly Step[] = [
			{ type: 'down', x: 0, y: 0, time: 10 },
			{ type: 'move', x: 0, y: 0, time: 20 },
			{ type: 'move', x: 0, y: -9, time: 300 },
			{ type: 'move', x: 0, y: -5, time: 304 },
		];
		const swiping = moves.reduce((state, step) => nextBrnDrawerState(state, eventOf(step), at).state, active);
		const ended = nextBrnDrawerState(swiping, eventOf({ type: 'up', x: 0, y: -5, time: 305 }), at).state;

		expect([swiping.kind, ended.kind]).toEqual(['swiping', 'dismissing']);
		expect(brnDrawerSwipeMovement(swiping, at)).toEqual({ x: 0, y: -5 });
		expect(brnDrawerSwipeMovement(ended, at)).toEqual({ x: 0, y: -5 });
	});

	it('scales the release animation between 0.1 and 1 by the remaining distance over the velocity', () => {
		const input = {
			swipeDirection: 'down' as const,
			attributed: true,
			reversed: false,
			size: brnPx(300),
			threshold: brnPx(150),
			snapPoints: null,
			active: null,
			sequential: false,
		};
		const motion = (delta: number, velocity: number) => ({
			delta: { x: 0, y: delta },
			velocity: { x: 0, y: velocity },
			releaseVelocity: { x: 0, y: 0 },
		});

		expect(brnDrawerReleaseScalar({ ...input, motion: motion(100, 0.1) })).toBeNull();
		expect(brnDrawerReleaseScalar({ ...input, motion: motion(100, 4) })).toBeCloseTo(0.1);
		expect(brnDrawerReleaseScalar({ ...input, motion: motion(100, 1) })).toBeCloseTo(0.1 + (120 / 280) * 0.9);
		expect(brnDrawerReleaseScalar({ ...input, motion: motion(100, 0.25) })).toBeCloseTo(1);
		expect(brnDrawerReleaseScalar({ ...input, motion: motion(300, 1) })).toBeNull();
	});
});
