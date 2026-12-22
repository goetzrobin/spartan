import {
	type BrnActivationDirection,
	type BrnPx,
	type BrnPxPoint,
	brnSwipeReversed,
	brnSwipeTurnedAt,
} from '@spartan-ng/brain/core/pure';

export type BrnDrawerReversal = 'none' | 'reversed';

export interface BrnDrawerTurn {
	readonly from: BrnPxPoint;
	readonly last: BrnPxPoint;
}

export interface BrnDrawerReversalMove {
	readonly before: BrnDrawerReversal;
	readonly directions: readonly BrnActivationDirection[];
	readonly firstTravel: BrnPx;
	readonly travelSinceTurn: BrnPx;
	readonly threshold: BrnPx;
}

export function brnDrawerTurn({ from, last }: BrnDrawerTurn, position: BrnPxPoint): BrnDrawerTurn {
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
