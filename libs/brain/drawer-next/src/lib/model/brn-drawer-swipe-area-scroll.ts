import { type BrnDrawerPoint, brnDrawerDisplacement } from './brn-drawer-gesture';
import type { BrnDrawerSwipeDirection } from './brn-drawer-model';
import type { BrnDrawerTouchScroll } from './brn-drawer-touch';

export type BrnDrawerSwipeAreaScroll = BrnDrawerTouchScroll;

export interface BrnDrawerSwipeAreaScrollMove {
	readonly scroll: BrnDrawerSwipeAreaScroll;
	readonly direction: BrnDrawerSwipeDirection;
	readonly crossAxis: boolean;
	readonly previous: BrnDrawerPoint;
	readonly offset: BrnDrawerPoint;
	readonly atScrollEdge: boolean;
}

export function brnDrawerSwipeAreaStartScroll(scroller: boolean): BrnDrawerSwipeAreaScroll {
	return scroller ? 'scroller-in-control' : 'no-scroller';
}

export function brnDrawerSwipeAreaScrollAfterMove(move: BrnDrawerSwipeAreaScrollMove): BrnDrawerSwipeAreaScroll {
	switch (move.scroll) {
		case 'no-scroller':
		case 'scroller-yielded': {
			return move.scroll;
		}
		case 'scroller-in-control': {
			const delta = brnDrawerDisplacement(
				move.direction,
				move.offset.x - move.previous.x,
				move.offset.y - move.previous.y,
			);
			return !move.crossAxis && delta > 0 && move.atScrollEdge ? 'scroller-yielded' : 'scroller-in-control';
		}
	}
}
