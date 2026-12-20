import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import type { BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnInitialDrawerTouchState, nextBrnDrawerTouchState } from './brn-drawer-touch';
import type {
	BrnDrawerTouchContext,
	BrnDrawerTouchEvent,
	BrnDrawerTouchMove,
	BrnDrawerTouchState,
} from './brn-drawer-touch-model';

export const down: BrnDrawerTouchContext = { swipeDirection: 'down', swipeEnabled: true };
export const finger: BrnDrawerSwipeSource = { kind: 'touch', touchId: 3 };
export const otherFinger: BrnDrawerSwipeSource = { kind: 'touch', touchId: 4 };

export function sample(x: number, y: number) {
	return { clientX: brnPx(x), clientY: brnPx(y), time: brnMs(10) };
}

export function move(x: number, y: number, facts: Partial<BrnDrawerTouchMove> = {}): BrnDrawerTouchEvent {
	return {
		type: 'touch-moved',
		source: finger,
		sample: sample(x, y),
		fingers: 1,
		pressesPopup: true,
		cancelable: true,
		selectsText: false,
		scroller: { kind: 'overflowing', atSwipeEdge: true },
		...facts,
	};
}

export function started(scroller: boolean, crossAxisTarget: boolean): BrnDrawerTouchEvent {
	return {
		type: 'touch-started',
		source: finger,
		sample: sample(100, 100),
		target: { kind: 'tracked', pressesPopup: true, scroller, crossAxisTarget },
	};
}

export function after(events: readonly BrnDrawerTouchEvent[]): BrnDrawerTouchState {
	return events.reduce(
		(state, event) => nextBrnDrawerTouchState(state, event, down).state,
		brnInitialDrawerTouchState(),
	);
}
