import {
	type BrnActivationDirection,
	type BrnPx,
	brnSwipeReversed,
	brnSwipeTurnedAt,
} from '@spartan-ng/brain/core/pure';
import type { BrnDrawerPoint } from './brn-drawer-gesture';

export type BrnDrawerReversal = 'none' | 'reversed';

export interface BrnDrawerTurn {
	readonly from: BrnDrawerPoint;
	readonly last: BrnDrawerPoint;
}

export interface BrnDrawerReversalMove {
	readonly before: BrnDrawerReversal;
	readonly directions: readonly BrnActivationDirection[];
	readonly firstTravel: BrnPx;
	readonly travelSinceTurn: BrnPx;
	readonly threshold: number;
}

export function brnDrawerTurn({ from, last }: BrnDrawerTurn, position: BrnDrawerPoint): BrnDrawerTurn {
	return {
		from: {
			x: brnSwipeTurnedAt(from.x, position.x, position.x - last.x),
			y: brnSwipeTurnedAt(from.y, position.y, position.y - last.y),
		},
		last: position,
	};
}

export function brnDrawerReversalAfter(move: BrnDrawerReversalMove): BrnDrawerReversal {
	if (move.travelSinceTurn > move.threshold) return 'none';
	return brnSwipeReversed(move.directions, move.firstTravel, move.travelSinceTurn) ? 'reversed' : move.before;
}
