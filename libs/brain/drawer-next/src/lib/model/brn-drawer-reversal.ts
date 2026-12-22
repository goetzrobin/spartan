import { type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';
import type { BrnDrawerPoint } from './brn-drawer-gesture';

export const BRN_DRAWER_REVERSE_CANCEL_DISTANCE = brnPx(10);

export type BrnDrawerReversal = 'none' | 'reversed';

export interface BrnDrawerTurn {
	readonly from: BrnDrawerPoint;
	readonly last: BrnDrawerPoint;
}

export interface BrnDrawerReversalMove {
	readonly before: BrnDrawerReversal;
	readonly firstTravel: BrnPx;
	readonly travelSinceTurn: BrnPx;
	readonly threshold: number;
	readonly oneWay: boolean;
}

function turnedAt(position: BrnPx, from: BrnPx, last: BrnPx): BrnPx {
	const step = position - last;
	return (step < 0 && position > from) || (step > 0 && position < from) ? position : from;
}

export function brnDrawerTurn({ from, last }: BrnDrawerTurn, position: BrnDrawerPoint): BrnDrawerTurn {
	return {
		from: { x: turnedAt(position.x, from.x, last.x), y: turnedAt(position.y, from.y, last.y) },
		last: position,
	};
}

export function brnDrawerReversalAfter(move: BrnDrawerReversalMove): BrnDrawerReversal {
	if (move.travelSinceTurn > move.threshold) return 'none';
	const reversed = move.oneWay && move.firstTravel - move.travelSinceTurn >= BRN_DRAWER_REVERSE_CANCEL_DISTANCE;
	return reversed ? 'reversed' : move.before;
}
