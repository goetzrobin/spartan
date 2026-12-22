import { type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';
import { brnDrawerSwipeSize, brnDrawerTakesBothWays } from './brn-drawer-derived';
import { type BrnDrawerPoint, brnDrawerDisplacement, brnDrawerDragToward } from './brn-drawer-gesture';
import type { BrnDrawerContext, BrnDrawerOwnedDrag } from './brn-drawer-model';
import { brnDrawerSwipeThreshold } from './brn-drawer-release';
import { type BrnDrawerTurn, brnDrawerReversalAfter } from './brn-drawer-reversal';
import type { Tracking } from './brn-drawer-step-helpers';

export type BrnDrawerOwnedStep = BrnDrawerOwnedDrag & { readonly threshold: BrnPx };

export function brnDrawerOwnedAfter(
	state: Tracking,
	moved: BrnDrawerPoint,
	turn: BrnDrawerTurn,
	context: BrnDrawerContext,
): BrnDrawerOwnedStep | null {
	const bothWays = brnDrawerTakesBothWays(context);
	if (state.kind !== 'swiping') {
		const toward = brnDrawerDragToward(context.swipeDirection, bothWays, moved);
		if (toward === null) return null;
		return {
			toward,
			firstTravel: brnPx(brnDrawerDisplacement(toward, moved.x, moved.y)),
			reversal: 'none',
			threshold: brnDrawerSwipeThreshold(brnDrawerSwipeSize(state.layout, context)),
		};
	}
	const { toward, firstTravel, reversal, threshold } = state;
	const travelSinceTurn = brnPx(brnDrawerDisplacement(toward, turn.last.x - turn.from.x, turn.last.y - turn.from.y));
	return {
		toward,
		firstTravel,
		reversal: brnDrawerReversalAfter({
			before: reversal,
			firstTravel,
			travelSinceTurn,
			threshold,
			directions: bothWays ? ['up', 'down'] : [toward],
		}),
		threshold,
	};
}
