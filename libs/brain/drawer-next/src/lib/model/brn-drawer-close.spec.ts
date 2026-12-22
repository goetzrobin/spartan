import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerSwipeDismissed, brnDrawerSwipeEnabled, brnDrawerSwipeMovement } from './brn-drawer-derived';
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
	popupHeight: brnPx(300),
	popupWidth: brnPx(200),
	viewportHeight: brnPx(400),
	rootFontSize: brnPx(16),
};

const context: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [0.5, 1],
	defaultSnapPoint: 0.5,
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

const waiting = after([
	{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 10) },
	{ type: 'swipe-moved', source: mouse, pointer: pointer(0, 10) },
	{ type: 'swipe-moved', source: mouse, pointer: pointer(200, 200) },
	{ type: 'swipe-released', source: mouse, pointer: pointer(200, 210) },
	{ type: 'swipe-close-answered', answer: 'waiting' },
]);

describe('BrnDrawer close', () => {
	it('carries the reason of the close into the snap point reset it asks for', () => {
		const step = nextBrnDrawerState(after([]), { type: 'closed', reason: 'close-press' }, context);
		expect(step.commands).toEqual([
			{ type: 'emit-snap-point-change', change: { kind: 'drawer-closed', value: 0.5, reason: 'close-press' } },
			{ type: 'unlisten-touch-moves' },
		]);
	});

	it('renders a drawer that waits for its parent to close it as resting', () => {
		expect(waiting.kind).toBe('awaiting-close');
		expect([brnDrawerSwipeDismissed(waiting), brnDrawerSwipeMovement(waiting, context).y]).toEqual([false, 0]);
	});

	it('restores the snap point of a waiting drawer on the next press, and starts that swipe', () => {
		const step = nextBrnDrawerState(
			waiting,
			{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 900) },
			context,
		);
		expect(step.state.kind).toBe('pressed');
		expect(step.commands.slice(0, 2)).toEqual([
			{ type: 'cancel-open-input-frame' },
			{ type: 'emit-snap-point-change', change: { kind: 'swipe-refused', value: 0.5 } },
		]);
	});

	it('resets a waiting drawer to the default snap point once its parent closes it', () => {
		const step = nextBrnDrawerState(waiting, { type: 'closed', reason: 'swipe' }, context);
		expect(step.state.kind).toBe('dismissed');
		expect(step.commands).toEqual([
			{ type: 'cancel-open-input-frame' },
			{ type: 'emit-snap-point-change', change: { kind: 'swipe-closed', value: 0.5 } },
			{ type: 'unlisten-touch-moves' },
		]);
	});

	it('restores a waiting drawer when no frame can be waited for, and leaves no wait to cancel', () => {
		const step = nextBrnDrawerState(waiting, { type: 'open-input-frame-ended', outcome: 'refused' }, context);
		expect(step.state.kind).toBe('resting');
		expect(step.commands).toEqual([{ type: 'emit-snap-point-change', change: { kind: 'swipe-refused', value: 0.5 } }]);
	});

	it('lets a swipe start only on an open drawer with no nested drawer open', () => {
		expect([brnDrawerSwipeEnabled(true, 0), brnDrawerSwipeEnabled(true, 1), brnDrawerSwipeEnabled(false, 0)]).toEqual([
			true,
			false,
			false,
		]);
	});

	it('restores instead of deciding a release once the popup unmounted mid-swipe, as drw-182', () => {
		const flick: readonly BrnDrawerEvent[] = [
			{ type: 'swipe-pressed', baseline: 'first-move', source: mouse, pointer: pointer(0, 1000) },
			{ type: 'swipe-moved', source: mouse, pointer: pointer(20, 1001) },
		];
		const release: BrnDrawerEvent = { type: 'swipe-released', source: mouse, pointer: pointer(30, 1003) };
		const mounted = after([...flick, { type: 'swipe-moved', source: mouse, pointer: pointer(30, 1002) }]);
		const unmounted = after([
			...flick,
			{ type: 'popup-unmounted' },
			{ type: 'swipe-moved', source: mouse, pointer: pointer(30, 1002) },
		]);

		expect(nextBrnDrawerState(mounted, release, context).state.kind).toBe('dismissing');
		expect(unmounted.kind).toBe('swiping');
		const step = nextBrnDrawerState(unmounted, release, context);
		expect([step.state.kind, step.state.kind === 'destroyed' ? null : step.state.popup]).toEqual([
			'resting',
			'unmounted',
		]);
		expect(step.commands).toEqual([{ type: 'release-pointer', pointerId: 1 }]);
	});
});
