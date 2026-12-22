import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerSwipeMovement } from './brn-drawer-derived';
import type {
	BrnDrawerContext,
	BrnDrawerEvent,
	BrnDrawerState,
	BrnDrawerSwipeBaseline,
	BrnDrawerSwipeSource,
} from './brn-drawer-model';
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

interface DragStart {
	readonly baseline: BrnDrawerSwipeBaseline;
	readonly firstMoves: readonly Point[];
	readonly popup: number;
}

const START: DragStart = { baseline: 'first-move', firstMoves: [[0, 0]], popup: 200 };

function at([x, y]: Point, time: number) {
	return { clientX: brnPx(x), clientY: brnPx(y), time: brnMs(time) };
}

function moved(point: Point, time: number): BrnDrawerEvent {
	return { type: 'swipe-moved', source: mouse, pointer: at(point, time) };
}

function dragged(context: BrnDrawerContext, path: readonly Point[], start: DragStart = START): BrnDrawerState {
	const events: readonly BrnDrawerEvent[] = [
		{
			type: 'measured',
			layout: {
				popupHeight: brnPx(start.popup),
				popupWidth: brnPx(start.popup),
				viewportHeight: brnPx(400),
				rootFontSize: brnPx(16),
			},
		},
		{ type: 'swipe-pressed', baseline: start.baseline, source: mouse, pointer: at([0, 0], 10) },
		...[...start.firstMoves, ...path].map((point, index) => moved(point, 1000 * (index + 1))),
	];
	return events.reduce<BrnDrawerState>(
		(state, event) => nextBrnDrawerState(state, event, context).state,
		brnInitialDrawerState({ kind: 'unset' }, context),
	);
}

function released(context: BrnDrawerContext, path: readonly Point[], start: DragStart = START): string {
	const release: BrnDrawerEvent = { type: 'swipe-released', source: mouse, time: brnMs(9000) };
	return nextBrnDrawerState(dragged(context, path, start), release, context).state.kind;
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
		[[9, 150, 120], 'dismissing'],
		[[10, 150, 120], 'resting'],
		[[5, 150, 120], 'dismissing'],
		[[5, 60, 150, 120], 'dismissing'],
		[[150, 120, 230], 'dismissing'],
		[[150, 120, 220], 'resting'],
	])('cancels the dismissal of a horizontal drawer with snap points on a reversal: %j is %s', (travels, kind) => {
		expect(released(right, across(travels))).toBe(kind);
	});

	it('keeps the dismissal of a left drawer on a reversal, since its first move already takes the axis without travel', () => {
		const left: BrnDrawerContext = { ...base, swipeDirection: 'left' };
		expect(released(left, across([-150, -120]))).toBe('dismissing');
	});

	it('cancels on a reversal for a touch that a scroller yielded, which has no move that only sets the baseline', () => {
		const yielded: DragStart = { ...START, baseline: 'press', firstMoves: [] };
		expect(released(right, across([150]), yielded)).toBe('dismissing');
		expect(released(right, across([150, 120]), yielded)).toBe('resting');
	});

	it('looks for the turn from the press, not from the first move', () => {
		const state = dragged(right, across([60]), { ...START, firstMoves: [[40, 0]] });
		expect(state).toMatchObject({ kind: 'swiping', origin: { x: 40 }, turn: { from: { x: 0 }, last: { x: 60 } } });
	});

	it('dismisses a drawer without a valid snap point in both directions', () => {
		expect(released(invalid, [[0, -101]])).toBe('dismissing');
		expect(released(invalid, [[0, -100]])).toBe('resting');
		expect(released(invalid, [[0, 101]])).toBe('dismissing');
	});

	it('treats an up drawer without a valid snap point the same, and keeps one without a height open', () => {
		expect(released({ ...invalid, swipeDirection: 'up' }, [[0, 101]])).toBe('dismissing');
		expect(released({ ...invalid, swipeDirection: 'up' }, [[0, -101]])).toBe('dismissing');
		expect(released(invalid, [[0, 150]], { ...START, popup: 0 })).toBe('resting');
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

	describe('when the popup is resized during the drag', () => {
		const grown = (context: BrnDrawerContext, path: readonly Point[], later?: Point): string => {
			const layout = {
				popupHeight: brnPx(300),
				popupWidth: brnPx(300),
				viewportHeight: brnPx(400),
				rootFontSize: brnPx(16),
			};
			const resized = nextBrnDrawerState(dragged(context, path), { type: 'measured', layout }, context).state;
			const events: readonly BrnDrawerEvent[] = [
				...(later === undefined ? [] : [moved(later, 8000)]),
				{ type: 'swipe-released', source: mouse, time: brnMs(9000) },
			];
			return events.reduce((state, event) => nextBrnDrawerState(state, event, context).state, resized).kind;
		};
		const plain: BrnDrawerContext = { ...base, snapPoints: [], defaultSnapPoint: null };

		it('keeps the threshold from the moment the drag took its axis', () => {
			expect(grown(right, [[120, 0]])).toBe('dismissing');
			expect(grown(invalid, [[0, 120]])).toBe('dismissing');
		});

		it('fixes the threshold again when the drag takes its axis', () => {
			expect(grown(right, [], [120, 0])).toBe('resting');
			expect(grown(right, [], [151, 0])).toBe('dismissing');
		});

		it('keeps the threshold from the press for a drag that never took its axis', () => {
			expect(grown(plain, [[150, 120]])).toBe('dismissing');
		});

		it('measures an owned drag without snap points against the size at the release', () => {
			expect(grown(plain, [[0, 120]])).toBe('resting');
			expect(grown(plain, [[0, 151]])).toBe('dismissing');
		});
	});

	it('resists an overdrag of a down drawer only', () => {
		const up: BrnDrawerContext = { ...base, swipeDirection: 'up' };
		expect(brnDrawerSwipeMovement(dragged(up, [[0, 49]]), up)).toEqual({ x: 0, y: 49 });
		expect(brnDrawerSwipeMovement(dragged(base, [[0, -49]]), base)).toEqual({ x: 0, y: -7 });
	});

	it('stops resisting once the release dismisses the drawer', () => {
		const pulledUp = dragged(invalid, [[0, -120]]);
		const release: BrnDrawerEvent = { type: 'swipe-released', source: mouse, time: brnMs(9000) };
		const ended = nextBrnDrawerState(pulledUp, release, invalid).state;
		expect(ended.kind).toBe('dismissing');
		expect(brnDrawerSwipeMovement(pulledUp, invalid).y).toBeCloseTo(-Math.sqrt(120));
		expect(brnDrawerSwipeMovement(ended, invalid)).toEqual({ x: 0, y: -120 });
	});
});
