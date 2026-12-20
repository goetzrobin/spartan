import { type BrnDrawerPoint, brnDrawerDisplacement } from './brn-drawer-gesture';
import type { BrnDrawerSwipeDirection } from './brn-drawer-model';
import type { BrnDrawerTouchScroll } from './brn-drawer-touch-model';

export type BrnDrawerSwipeAreaScroll = BrnDrawerTouchScroll;

export type BrnDrawerSwipeAreaScrollerReading =
	{ readonly kind: 'not-observed' } | { readonly kind: 'observed'; readonly overflowing: boolean };

export type BrnDrawerSwipeAreaScrollEdgeReading =
	{ readonly kind: 'not-observed' } | { readonly kind: 'observed'; readonly atScrollEdge: boolean };

export interface BrnDrawerSwipeAreaScrollMove {
	readonly scroll: BrnDrawerSwipeAreaScroll;
	readonly direction: BrnDrawerSwipeDirection;
	readonly crossAxis: boolean;
	readonly previous: BrnDrawerPoint;
	readonly offset: BrnDrawerPoint;
	readonly scrollEdge: BrnDrawerSwipeAreaScrollEdgeReading;
}

export function brnDrawerSwipeAreaStartScroll(scroller: BrnDrawerSwipeAreaScrollerReading): BrnDrawerSwipeAreaScroll {
	switch (scroller.kind) {
		case 'not-observed': {
			return 'no-scroller';
		}
		case 'observed': {
			return scroller.overflowing ? 'scroller-in-control' : 'no-scroller';
		}
	}
}

function yieldsAtEdge(edge: BrnDrawerSwipeAreaScrollEdgeReading): boolean {
	switch (edge.kind) {
		case 'not-observed': {
			return false;
		}
		case 'observed': {
			return edge.atScrollEdge;
		}
	}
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
			return !move.crossAxis && delta > 0 && yieldsAtEdge(move.scrollEdge) ? 'scroller-yielded' : 'scroller-in-control';
		}
	}
}
